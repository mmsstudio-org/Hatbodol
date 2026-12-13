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
const OTP_DAILY_LIMIT = 5;
const OTP_MAX_ATTEMPTS = 5;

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

  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const [latest, userCount, phoneCount] = await Promise.all([
    db.phoneVerification.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    db.phoneVerification.count({
      where: { userId, createdAt: { gte: dayAgo } },
    }),
    db.phoneVerification.count({
      where: { phone, createdAt: { gte: dayAgo } },
    }),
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
  if (userCount >= OTP_DAILY_LIMIT || phoneCount >= OTP_DAILY_LIMIT) {
    throw new PhoneOtpError("daily_limit");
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
