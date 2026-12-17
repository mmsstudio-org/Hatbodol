// HatBadal — API rate limiting (server side).
//
// Design: DB-backed counters. Every allowed attempt writes one
// RateLimitHit row per subject (user and/or hashed IP); a check
// counts rows inside the sliding window. This works the same on
// every serverless instance, unlike an in-memory counter, which
// on Vercel would reset per instance and let the real limit
// multiply by the instance count. Honest limits of this design:
// check-then-insert is not atomic, so a burst of truly parallel
// requests can overshoot by a few; and if the database read
// fails, the limiter fails OPEN (the request proceeds) so a DB
// hiccup never locks everyone out. OTP sending does not use this
// helper: it counts PhoneVerification rows and fails closed with
// the rest of that flow, before any SMS is sent.
//
// IP addresses are stored only as SHA-256 hashes.

import { createHash } from "node:crypto";
import db from "@/lib/db";
import { getSetting } from "@/lib/site-settings";
import { RATE_LIMIT_SETTING_DEFAULTS } from "@/lib/rate-limit-shared";

export function getClientIp(request: Request): string | null {
  // Platform headers first; they are set by the host and cannot be
  // spoofed by the browser. X-Forwarded-For is the fallback and its
  // LAST hop is the one our trusted proxy appended (the leftmost is
  // client-supplied and spoofable).
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last;
  }
  return null;
}

export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  return createHash("sha256").update(ip).digest("hex");
}

async function limitValue(key: string): Promise<number> {
  const raw = await getSetting<unknown>(
    "TECHNICAL",
    key,
    RATE_LIMIT_SETTING_DEFAULTS[key] ?? 0,
  );
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return RATE_LIMIT_SETTING_DEFAULTS[key] ?? 0;
  return Math.floor(n);
}

export interface RateLimitResult {
  ok: boolean;
  retryAfterSeconds: number;
}

/** Count one attempt against the user and IP limits for a bucket.
 *  Either key may be omitted. A limit of 0 is off. When blocked,
 *  nothing is recorded, so retrying does not extend the window. */
export async function checkRateLimit(options: {
  bucket: string;
  request: Request;
  userId?: string | null;
  userLimitKey?: string;
  ipLimitKey?: string;
  windowMs?: number;
  /** When true, a limiter DB error blocks the request (429) instead
   *  of letting it through. Use for sensitive buckets (auth, upload,
   *  report, proposal) so an outage cannot disable the limit. */
  failClosed?: boolean;
}): Promise<RateLimitResult> {
  const windowMs = options.windowMs ?? 60 * 60 * 1000;
  const since = new Date(Date.now() - windowMs);
  const subjects: { subjectHash: string; limitKey: string }[] = [];
  if (options.userId && options.userLimitKey) {
    subjects.push({
      subjectHash: `user:${options.userId}`,
      limitKey: options.userLimitKey,
    });
  }
  const ipHash = hashIp(getClientIp(options.request));
  if (ipHash && options.ipLimitKey) {
    subjects.push({ subjectHash: `ip:${ipHash}`, limitKey: options.ipLimitKey });
  }
  if (subjects.length === 0) return { ok: true, retryAfterSeconds: 0 };

  try {
    let retryAfterSeconds = 0;
    for (const subject of subjects) {
      const limit = await limitValue(subject.limitKey);
      if (limit <= 0) continue;
      const rows = (await db.rateLimitHit.findMany({
        where: {
          bucket: options.bucket,
          subjectHash: subject.subjectHash,
          createdAt: { gte: since },
        },
        orderBy: { createdAt: "asc" },
        select: { createdAt: true },
        take: limit,
      })) as { createdAt: Date }[];
      if (rows.length >= limit) {
        const oldest = rows[0].createdAt.getTime();
        const wait = Math.ceil((oldest + windowMs - Date.now()) / 1000);
        retryAfterSeconds = Math.max(retryAfterSeconds, Math.max(1, wait));
      }
    }
    if (retryAfterSeconds > 0) {
      return { ok: false, retryAfterSeconds };
    }
    await db.rateLimitHit.createMany({
      data: subjects.map((s) => ({
        bucket: options.bucket,
        subjectHash: s.subjectHash,
      })),
    });
    // Opportunistic cleanup of this bucket's expired rows, so the
    // table stays small without a cron. Fire and forget.
    void db.rateLimitHit
      .deleteMany({
        where: { bucket: options.bucket, createdAt: { lt: since } },
      })
      .catch(() => undefined);
    return { ok: true, retryAfterSeconds: 0 };
  } catch {
    // Fail closed for sensitive buckets: a limiter DB error must not
    // silently remove the limit. Low-risk buckets still fail open so
    // a hiccup never takes the whole site down.
    return options.failClosed
      ? { ok: false, retryAfterSeconds: 60 }
      : { ok: true, retryAfterSeconds: 0 };
  }
}

/** Standard 429 with a clear Bangla + English message. */
export function rateLimitResponse(retryAfterSeconds: number): Response {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  const bnDigits = String(minutes).replace(
    /\d/g,
    (d) => "০১২৩৪৫৬৭৮৯"[+d],
  );
  return Response.json(
    {
      error: `অনেক বেশি চেষ্টা হয়েছে। প্রায় ${bnDigits} মিনিট পরে আবার চেষ্টা করুন। / Too many attempts. Please try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      code: "rate_limited",
      retryAfterSeconds,
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    },
  );
}

/** Convenience: returns a 429 Response when blocked, else null. */
export async function enforceRateLimit(
  options: Parameters<typeof checkRateLimit>[0],
): Promise<Response | null> {
  const result = await checkRateLimit(options);
  return result.ok ? null : rateLimitResponse(result.retryAfterSeconds);
}
