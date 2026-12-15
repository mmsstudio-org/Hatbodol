// HatBodol — phone number binding, status and misuse reports.

import db from "@/lib/db";
import { isPhoneVerificationRequired } from "@/lib/site-settings";
import { isSmsConfigured } from "@/lib/sms";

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
    // OTP exists only when the admin requires verification. With
    // the toggle OFF the user just saves the number: no OTP option
    // is offered anywhere, and posting is not blocked.
    otpAvailable: verificationRequired && (await isSmsConfigured()),
  };
}

/** Save the user's own phone without OTP. Throws Error("invalid"),
 * Error("taken") or Error("verification_required"). When verification
 * is required and SMS works, a direct save is refused: the number
 * must go through the pending OTP flow so a wrong number is never
 * stored. The already-verified same number may re-save as a no-op. */
/** Posting gate: true when verification is required and this user
 *  has no verified phone yet (no number, or a saved unverified
 *  one). Toggle OFF never blocks posting. */
export async function phonePostingBlocked(userId: string): Promise<boolean> {
  if (!(await isPhoneVerificationRequired())) return false;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { phoneVerifiedAt: true },
  });
  return !user?.phoneVerifiedAt;
}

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

