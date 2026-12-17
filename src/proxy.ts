// HatBadal — proxy (Next.js 16; the old "middleware" convention).
// One choke point for API mutations so a route that forgets its own
// guard is still protected, a baseline nosniff header on API
// responses, and the login-2FA API gate (14 Dec 2026): a signed-in
// session whose user has TOTP enrolled but has not passed this
// login's challenge gets 403 needLoginTwoFactor on every API
// except the auth endpoints themselves (status, challenge, setup,
// sign-out) and brand assets. Non-browser callers (Telegram
// webhook, cron, MCP) send no session cookie, so they pass
// through untouched. Proxy runs on the Node.js runtime in
// Next.js 16, so the session lookup can use Prisma.

import { NextResponse, type NextRequest } from "next/server";
import db from "@/lib/db";
import { sessionTokenFromCookieHeader } from "@/lib/totp";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** APIs an unverified login session may still reach. */
const LOGIN_TOTP_ALLOW = ["/api/auth/", "/api/brand/"];

type UnknownFn = (args: unknown) => Promise<unknown>;

/** True when this request carries an enrolled-but-unverified
 *  login session. No cookie, unknown/expired session, or a user
 *  without TOTP all pass. A database failure fails open (logged)
 *  so a missing migration cannot take every API down; the UI
 *  gate still redirects to the challenge. */
async function needsLoginChallenge(
  request: NextRequest,
): Promise<boolean> {
  const token = sessionTokenFromCookieHeader(
    request.headers.get("cookie"),
  );
  if (!token) return false;
  try {
    const findUnique = (
      db as unknown as { session: { findUnique: UnknownFn } }
    ).session.findUnique;
    const row = (await findUnique({
      where: { sessionToken: token },
      select: {
        totpVerifiedAt: true,
        expires: true,
        user: { select: { totpEnabled: true } },
      },
    })) as {
      totpVerifiedAt: Date | null;
      expires: Date;
      user: { totpEnabled: boolean } | null;
    } | null;
    if (!row || !row.user?.totpEnabled) return false;
    if (new Date(row.expires).getTime() <= Date.now()) return false;
    return !row.totpVerifiedAt;
  } catch (e) {
    console.error("login 2FA gate lookup failed", e);
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { method } = request;
  const { pathname } = request.nextUrl;
  if (MUTATING.has(method)) {
    const secFetchSite = request.headers.get("sec-fetch-site");
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    let bad = secFetchSite === "cross-site";
    if (!bad && origin && host) {
      try {
        bad = new URL(origin).host !== host;
      } catch {
        bad = true;
      }
    }
    if (bad) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }
  if (
    !LOGIN_TOTP_ALLOW.some((prefix) => pathname.startsWith(prefix)) &&
    (await needsLoginChallenge(request))
  ) {
    return NextResponse.json(
      {
        error: "Login verification required",
        needLoginTwoFactor: true,
      },
      { status: 403 },
    );
  }
  const res = NextResponse.next();
  res.headers.set("X-Content-Type-Options", "nosniff");
  return res;
}

export const config = {
  matcher: "/api/:path*",
};
