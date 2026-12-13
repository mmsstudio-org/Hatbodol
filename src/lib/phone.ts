// HatBodol — phone numbers.
// One phone binds to exactly one account (User.phone is @unique).
// Verification is an admin toggle (Site Setting
// phone_verification_required, default OFF). Toggle OFF: a saved phone
// just works, and SMS verification is optional after saving. Toggle
// ON with SMS configured: a new number is pending only, it is saved
// and verified together when the OTP confirms, so a wrong number is
// never stored. Toggle ON without SMS: the number saves unverified
// and an admin marks it verified (manual fallback). Misuse is reported as a Report
// with reason "phone_misuse" and targetUserId; an admin unbinds the
// number from Admin > Users ("Remove phone number").

import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import db from "@/lib/db";
import { isPhoneVerificationRequired, getSetting } from "@/lib/site-settings";
import { isSmsConfigured, sendSms } from "@/lib/sms";

/** Normalize a Bangladeshi mobile number to 01XXXXXXXXX, or null. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-()]/g, "");
  let n = digits;
  if (n.startsWith("+880")) n = `0${n.slice(4)}`;
  else if (n.startsWith("880")) n = `0${n.slice(3)}`;
  if (!/^01[3-9]\d{8}$/.test(n)) return null;
  return n;
}

export function maskPhone(phone: string): string {
  return `****${phone.slice(-4)}`;
}

export interface PhoneStatus {
  phone: string | null;
  verified: boolean;
  verificationRequired: boolean;
  otpAvailable: boolean;
}

export async function getPhoneStatus(userId: string): Promise<PhoneStatus> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { phone: true, phoneVerifiedAt: true },
  });
  const verificationRequired = await isPhoneVerificationRequired();
  return {
    phone: user?.phone ?? null,
    verified: Boolean(user?.phoneVerifiedAt),
    verificationRequired,
    // OTP is offered whenever SMS works: required when the toggle
    // is on, optional after saving when it is off.
    otpAvailable: await isSmsConfigured(),
  };
}

/** Save the user's own phone without OTP. Throws Error("invalid"),
 * Error("taken") or Error("verification_required"). When verification
 * is required and SMS works, a direct save is refused: the number
 * must go through the pending OTP flow so a wrong number is never
 * stored. The already-verified same number may re-save as a no-op. */
export async function setUserPhone(
  userId: string,
  rawPhone: string,
): Promise<PhoneStatus> {
  const phone = normalizePhone(rawPhone);
  if (!phone) throw new Error("invalid");
  const taken = await db.user.findFirst({
    where: { phone, id: { not: userId } },
    select: { id: true },
  });
  if (taken) throw new Error("taken");
  const current = await db.user.findUnique({
    where: { id: userId },
    select: { phone: true, phoneVerifiedAt: true },
  });
  const sameVerifiedNumber =
    current?.phone === phone && Boolean(current.phoneVerifiedAt);
  if (!sameVerifiedNumber) {
    const [required, smsConfigured] = await Promise.all([
      isPhoneVerificationRequired(),
      isSmsConfigured(),
    ]);
    if (required && smsConfigured) {
      throw new Error("verification_required");
    }
  }
  const data: {
    phone: string;
    phoneVerifiedAt: Date | null;
  } = {
    phone,
    phoneVerifiedAt: sameVerifiedNumber ? current.phoneVerifiedAt : null,
  };
  // A changed number loses phone verification until verified again.
  await db.user.update({ where: { id: userId }, data });
  await db.auditLog.create({
    data: {
      actorId: userId,
      action: "phone.set",
      entityType: "User",
      entityId: userId,
      details: { phone: maskPhone(phone) },
    },
  });
  return getPhoneStatus(userId);
}

/** Admin unbinds a user's phone ("Remove phone number"). */
export async function removeUserPhone(
  adminId: string,
  userId: string,
): Promise<void> {
  const target = await db.user.findUnique({
    where: { id: userId },
    select: { phone: true },
  });
  if (!target?.phone) throw new Error("no_phone");
  const data = { phone: null, phoneVerifiedAt: null };
  await db.user.update({ where: { id: userId }, data });
  await db.auditLog.create({
    data: {
      actorId: adminId,
      action: "phone.remove",
      entityType: "User",
      entityId: userId,
      details: { phone: maskPhone(target.phone) },
    },
  });
}

/** Admin marks a user's phone verified (manual fallback). */
export async function markPhoneVerified(
  adminId: string,
  userId: string,
): Promise<void> {
  const target = await db.user.findUnique({
    where: { id: userId },
    select: { phone: true },
  });
  if (!target?.phone) throw new Error("no_phone");
  const data = { phoneVerifiedAt: new Date() };
  await db.user.update({ where: { id: userId }, data });
  await db.auditLog.create({
    data: {
      actorId: adminId,
      action: "phone.verify",
      entityType: "User",
      entityId: userId,
      details: { phone: maskPhone(target.phone) },
    },
  });
}

/** Report that someone is using another person's phone number. */
export async function reportPhoneMisuse(
  reporterId: string,
  targetUserId: string,
  details?: string,
): Promise<string> {
  const report = await db.report.create({
    data: {
      reporterId,
      targetUserId,
      reason: "phone_misuse",
      details: details ?? null,
    },
  });
  return report.id;
}


export type PhoneOtpErrorCode =
  | "invalid_phone"
  | "taken"
  | "not_available"
  | "cooldown"
  | "hourly_limit"
  | "ip_limit"
  | "daily_limit"
  | "send_failed"
  | "invalid_code"
  | "expired_code";

export class PhoneOtpError extends Error {
  code: PhoneOtpErrorCode;
  retryAfterSeconds?: number;

  constructor(code: PhoneOtpErrorCode, retryAfterSeconds?: number) {
    super(code);
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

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
  // SMS is the only gate: verification may be required by the admin
  // toggle or chosen optionally after a plain save.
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

/** Shared HTTP shape for OTP errors: clear Bangla + English
 *  message, 429s carry Retry-After. */
export function phoneOtpErrorResponse(error: PhoneOtpError): Response {
  const messages: Record<PhoneOtpErrorCode, [string, number]> = {
    invalid_phone: [
      "সঠিক ফোন নম্বর দিন, যেমন 01XXXXXXXXX। / Enter a valid phone number, like 01XXXXXXXXX.",
      400,
    ],
    taken: [
      "এই নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে। / This number is already used by another account.",
      409,
    ],
    not_available: [
      "SMS দিয়ে ফোন যাচাই এখন চালু নেই। / Phone verification by SMS is not available right now.",
      503,
    ],
    cooldown: [
      "কিছুক্ষণ পরে আবার কোড পাঠান। / Please wait a little before requesting another code.",
      429,
    ],
    hourly_limit: [
      "এই নম্বরে এই ঘণ্টায় অনেকবার কোড পাঠানো হয়েছে। পরে আবার চেষ্টা করুন। / Too many codes sent to this number this hour. Please try again later.",
      429,
    ],
    ip_limit: [
      "এই সংযোগ থেকে অনেকবার কোড চাওয়া হয়েছে। পরে আবার চেষ্টা করুন। / Too many code requests from this connection. Please try again later.",
      429,
    ],
    daily_limit: [
      "আজকের কোড পাঠানোর সীমা শেষ। পরে আবার চেষ্টা করুন। / Today's code limit is finished. Please try again later.",
      429,
    ],
    send_failed: [
      "SMS পাঠানো যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন। / The SMS could not be sent. Please try again later.",
      503,
    ],
    invalid_code: [
      "কোডটি সঠিক নয়। SMS-এর ৬ সংখ্যার কোডটি আবার দেখুন। / The code is not correct. Check the 6-digit code in the SMS again.",
      400,
    ],
    expired_code: [
      "কোডটির মেয়াদ শেষ। নতুন কোড পাঠান। / The code has expired. Request a new code.",
      400,
    ],
  };
  const [message, status] = messages[error.code];
  return Response.json(
    {
      error: message,
      code: error.code,
      ...(error.retryAfterSeconds
        ? { retryAfterSeconds: error.retryAfterSeconds }
        : {}),
    },
    {
      status,
      ...(status === 429 && error.retryAfterSeconds
        ? { headers: { "Retry-After": String(error.retryAfterSeconds) } }
        : {}),
    },
  );
}
