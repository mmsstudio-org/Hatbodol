// HatBadal — phone OTP request and confirmation.

import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import db from "@/lib/db";
import { getSetting, isPhoneVerificationRequired } from "@/lib/site-settings";
import { isSmsConfigured, sendSms } from "@/lib/sms";
import {
  getPhoneStatus, maskPhone, normalizePhone, type PhoneStatus,
} from "./core";
import { PhoneOtpError } from "./errors";

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

/** Admin-set OTP limit (TECHNICAL setting). 0 turns it off. */
async function otpLimit(key: string, fallback: number): Promise<number> {
  const raw = await getSetting<unknown>("TECHNICAL", key, fallback);
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.floor(n);
}

function retryAfterFrom(oldest: Date | undefined, windowMs: number): number {
  if (!oldest) return Math.ceil(windowMs / 1000);
  return Math.max(
    1,
    Math.ceil((oldest.getTime() + windowMs - Date.now()) / 1000),
  );
}

function hashPhoneOtp(userId: string, phone: string, code: string): string {
  return createHash("sha256")
    .update(`${userId}:${phone}:${code}`)
    .digest("hex");
}

async function assertOtpAvailable(): Promise<void> {
  // OTP is sent only when the admin requires verification and SMS
  // works. Toggle OFF means plain save only, so no code is ever
  // sent (and no SMS cost is spent) for optional verification.
  if (!(await isPhoneVerificationRequired())) {
    throw new PhoneOtpError("not_available");
  }
  if (!(await isSmsConfigured())) {
    throw new PhoneOtpError("not_available");
  }
}

/**
 * Send a phone OTP through the configured Relay SMS gateway.
 * The plain code is never stored or returned; only its hash is.
 */
export async function requestPhoneOtp(
  userId: string,
  rawPhone?: string,
  ipHash?: string | null,
): Promise<{ phone: string; expiresInSeconds: number; resendAfterSeconds: number }> {
  await assertOtpAvailable();
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { phone: true },
  });
  const phone = normalizePhone(rawPhone?.trim() || user?.phone || "");
  if (!phone) throw new PhoneOtpError("invalid_phone");
  const taken = await db.user.findFirst({
    where: { phone, id: { not: userId } },
    select: { id: true },
  });
  if (taken) throw new PhoneOtpError("taken");

  // Rate limits are checked BEFORE any SMS is sent, counting
  // PhoneVerification rows (DB-backed, so they hold across
  // serverless instances and across accounts for the same phone).
  // Limits are admin-set in Site Settings TECHNICAL; 0 is off.
  const now = new Date();
  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const [phoneHourlyLimit, phoneDailyLimit, ipHourlyLimit] =
    await Promise.all([
      otpLimit("otp_phone_hourly_limit", 3),
      otpLimit("otp_phone_daily_limit", 5),
      otpLimit("otp_ip_hourly_limit", 10),
    ]);
  const oldestIn = async (
    where: Record<string, unknown>,
    take: number,
  ): Promise<{ count: number; oldest?: Date }> => {
    if (take <= 0) return { count: 0 };
    const rows = (await db.phoneVerification.findMany({
      where,
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
      take,
    })) as { createdAt: Date }[];
    return { count: rows.length, oldest: rows[0]?.createdAt };
  };
  const [latest, phoneHour, phoneDay, userDay, ipHour] = await Promise.all([
    db.phoneVerification.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    oldestIn({ phone, createdAt: { gte: hourAgo } }, phoneHourlyLimit),
    oldestIn({ phone, createdAt: { gte: dayAgo } }, phoneDailyLimit),
    oldestIn({ userId, createdAt: { gte: dayAgo } }, phoneDailyLimit),
    ipHash
      ? oldestIn({ ipHash, createdAt: { gte: hourAgo } }, ipHourlyLimit)
      : Promise.resolve({ count: 0, oldest: undefined }),
  ]);
  if (latest) {
    const elapsed = now.getTime() - latest.createdAt.getTime();
    if (elapsed < OTP_RESEND_MS) {
      throw new PhoneOtpError(
        "cooldown",
        Math.ceil((OTP_RESEND_MS - elapsed) / 1000),
      );
    }
  }
  if (phoneHourlyLimit > 0 && phoneHour.count >= phoneHourlyLimit) {
    throw new PhoneOtpError(
      "hourly_limit",
      retryAfterFrom(phoneHour.oldest, 60 * 60 * 1000),
    );
  }
  if (ipHourlyLimit > 0 && ipHash && ipHour.count >= ipHourlyLimit) {
    throw new PhoneOtpError(
      "ip_limit",
      retryAfterFrom(ipHour.oldest, 60 * 60 * 1000),
    );
  }
  if (
    phoneDailyLimit > 0 &&
    (phoneDay.count >= phoneDailyLimit || userDay.count >= phoneDailyLimit)
  ) {
    const oldest =
      phoneDay.count >= phoneDailyLimit ? phoneDay.oldest : userDay.oldest;
    throw new PhoneOtpError(
      "daily_limit",
      retryAfterFrom(oldest, 24 * 60 * 60 * 1000),
    );
  }

  const code = String(randomInt(100000, 1000000));
  // A new code replaces every older unused code for this number.
  await db.phoneVerification.updateMany({
    where: { userId, phone, consumedAt: null },
    data: { consumedAt: now },
  });
  const record = await db.phoneVerification.create({
    data: {
      userId,
      phone,
      ipHash: ipHash ?? null,
      codeHash: hashPhoneOtp(userId, phone, code),
      expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
    },
    select: { id: true },
  });

  const siteTitle = await getSetting<string>(
    "BASIC",
    "site_title_bn",
    "হাতবদল",
  );
  const sent = await sendSms(
    phone,
    `${siteTitle} ফোন যাচাইয়ের কোড: ${code}। কোডটি ৫ মিনিটের মধ্যে ব্যবহার করুন। কারও সাথে শেয়ার করবেন না।`,
  );
  if (!sent.ok) {
    await db.phoneVerification.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    throw new PhoneOtpError("send_failed");
  }
  await db.auditLog.create({
    data: {
      actorId: userId,
      action: "phone.otp_request",
      entityType: "User",
      entityId: userId,
      details: { phone: maskPhone(phone) },
    },
  });
  return {
    phone,
    expiresInSeconds: OTP_EXPIRY_MS / 1000,
    resendAfterSeconds: OTP_RESEND_MS / 1000,
  };
}

/** Confirm a phone OTP and bind + verify the number on success. */
export async function confirmPhoneOtp(
  userId: string,
  rawPhone: string,
  rawCode: string,
): Promise<PhoneStatus> {
  await assertOtpAvailable();
  const phone = normalizePhone(rawPhone);
  const code = rawCode.replace(/\s+/g, "");
  if (!phone) throw new PhoneOtpError("invalid_phone");
  if (!/^\d{6}$/.test(code)) throw new PhoneOtpError("invalid_code");
  const taken = await db.user.findFirst({
    where: { phone, id: { not: userId } },
    select: { id: true },
  });
  if (taken) throw new PhoneOtpError("taken");

  const record = await db.phoneVerification.findFirst({
    where: { userId, phone, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!record || record.expiresAt.getTime() <= Date.now()) {
    if (record) {
      await db.phoneVerification.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });
    }
    throw new PhoneOtpError("expired_code");
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await db.phoneVerification.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    throw new PhoneOtpError("expired_code");
  }

  const expected = Buffer.from(record.codeHash, "hex");
  const actual = Buffer.from(hashPhoneOtp(userId, phone, code), "hex");
  const matches =
    expected.length === actual.length && timingSafeEqual(expected, actual);
  if (!matches) {
    const attempts = record.attempts + 1;
    await db.phoneVerification.update({
      where: { id: record.id },
      data: {
        attempts,
        ...(attempts >= OTP_MAX_ATTEMPTS
          ? { consumedAt: new Date() }
          : {}),
      },
    });
    throw new PhoneOtpError("invalid_code");
  }

  try {
    await db.$transaction([
      db.phoneVerification.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      }),
      db.user.update({
        where: { id: userId },
        data: {
          phone,
          phoneVerifiedAt: new Date(),
        },
      }),
      db.auditLog.create({
        data: {
          actorId: userId,
          action: "phone.otp_verify",
          entityType: "User",
          entityId: userId,
          details: { phone: maskPhone(phone) },
        },
      }),
    ]);
  } catch (e) {
    if ((e as { code?: unknown } | null)?.code === "P2002") {
      throw new PhoneOtpError("taken");
    }
    throw e;
  }
  return getPhoneStatus(userId);
}

