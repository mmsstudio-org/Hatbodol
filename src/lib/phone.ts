// HatBodol — phone numbers.
// One phone binds to exactly one account (User.phone is @unique).
// Verification is an admin toggle (Site Setting
// phone_verification_required, default OFF). Toggle OFF: a saved phone
// just works, no verification needed. Toggle ON: a saved phone stays
// unverified until an admin marks it verified (SMS OTP comes later,
// when an SMS provider is configured). Misuse is reported as a Report
// with reason "phone_misuse" and targetUserId; an admin unbinds the
// number from Admin > Users ("Remove phone number").

import db from "@/lib/db";
import { isPhoneVerificationRequired } from "@/lib/site-settings";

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
}

export async function getPhoneStatus(userId: string): Promise<PhoneStatus> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { phone: true, phoneVerifiedAt: true },
  });
  return {
    phone: user?.phone ?? null,
    verified: Boolean(user?.phoneVerifiedAt),
    verificationRequired: await isPhoneVerificationRequired(),
  };
}

/** Save the user's own phone. Throws Error("invalid") or Error("taken"). */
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
    select: { verificationLevel: true },
  });
  const data: {
    phone: string;
    phoneVerifiedAt: null;
    verificationLevel?: "L0";
  } = { phone, phoneVerifiedAt: null };
  // A changed number loses its L1 phone verification.
  if (current?.verificationLevel === "L1") data.verificationLevel = "L0";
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
    select: { phone: true, verificationLevel: true },
  });
  if (!target?.phone) throw new Error("no_phone");
  const data: {
    phone: null;
    phoneVerifiedAt: null;
    verificationLevel?: "L0";
  } = { phone: null, phoneVerifiedAt: null };
  if (target.verificationLevel === "L1") data.verificationLevel = "L0";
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

/** Admin marks a user's phone verified (used until SMS OTP exists). */
export async function markPhoneVerified(
  adminId: string,
  userId: string,
): Promise<void> {
  const target = await db.user.findUnique({
    where: { id: userId },
    select: { phone: true, verificationLevel: true },
  });
  if (!target?.phone) throw new Error("no_phone");
  const data: { phoneVerifiedAt: Date; verificationLevel?: "L1" } = {
    phoneVerifiedAt: new Date(),
  };
  if (target.verificationLevel === "L0") data.verificationLevel = "L1";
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
