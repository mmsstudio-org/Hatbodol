// HatBodol — tutor/guardian admin decisions, shared by the
// admin panel API and the Telegram webhook buttons. Every
// decision is audit-logged and notifies the user (in-app + push
// via notifyUser). Verification decisions delete the document
// cipher; only the verified mark + decision audit stay.

import db from "@/lib/db";
import { notifyUser } from "@/lib/push";
import { deleteObject } from "@/lib/storage";
import {
  auditTutor,
  extendTutorAccess,
  extendTutorAccessUntil,
  notifyMatchesForGuardian,
  notifyMatchesForTutor,
} from "@/lib/tutors";

export async function decideTutorVerification(
  profileId: string,
  approved: boolean,
  reason: string,
  actorId: string | null,
  via: "admin" | "telegram",
): Promise<{ ok: boolean; error?: string }> {
  const row = await db.tutorProfile.findUnique({
    where: { id: profileId },
    select: {
      id: true,
      userId: true,
      verified: true,
      verifiedAt: true,
      verificationSubmittedAt: true,
      expiresAt: true,
      verificationDocCipher: true,
      verificationDocDriveCipher: true,
      verificationDoc2Cipher: true,
      verificationDoc2DriveCipher: true,
    },
  });
  if (!row) return { ok: false, error: "Tutor not found" };
  const t = row as unknown as {
    userId: string;
    verified: boolean;
    verifiedAt: Date | null;
    verificationSubmittedAt: Date | null;
    expiresAt: Date | null;
    verificationDocCipher: string | null;
    verificationDocDriveCipher: string | null;
    verificationDoc2Cipher: string | null;
    verificationDoc2DriveCipher: string | null;
  };
  const clearedDocs = {
    verificationDocCipher: null,
    verificationDocType: null,
    verificationDocDriveCipher: null,
    verificationDoc2Cipher: null,
    verificationDoc2Type: null,
    verificationDoc2DriveCipher: null,
  };
  if (t.verified && approved)
    return { ok: false, error: "Already verified" };
  // Never approve verification without a submitted document,
  // whichever surface asks (admin pending tab or Telegram).
  // Re-review after a sensitive change: previously verified, no
  // new document; admin re-approves the changed profile itself.
  const reReview = Boolean(t.verifiedAt && t.verificationSubmittedAt);
  if (
    approved &&
    !reReview &&
    !t.verificationDocCipher &&
    !t.verificationDocDriveCipher &&
    !t.verificationDoc2Cipher &&
    !t.verificationDoc2DriveCipher
  )
    return { ok: false, error: "No verification document submitted" };
  const hasPaidTime =
    t.expiresAt !== null && t.expiresAt.getTime() > Date.now();
  await db.tutorProfile.update({
    where: { id: profileId },
    data: approved
      ? {
          verified: true,
          verifiedAt: new Date(),
          ...clearedDocs,
          verificationDecisionAt: new Date(),
          verificationDecisionById: actorId,
          verificationRejectReason: null,
          rejectReason: null,
          status: hasPaidTime ? "ACTIVE" : "PENDING",
        }
      : {
          verified: false,
          ...clearedDocs,
          verificationDecisionAt: new Date(),
          verificationDecisionById: actorId,
          verificationRejectReason: reason || "Rejected by admin",
          rejectReason: reason || "Rejected by admin",
          status: "REJECTED",
        },
  });
  await auditTutor(
    actorId,
    approved ? "tutor.verify_approve" : "tutor.verify_reject",
    "TutorProfile",
    profileId,
    { via, reason: reason || undefined, docDeleted: Boolean(
        t.verificationDocCipher ||
          t.verificationDocDriveCipher ||
          t.verificationDoc2Cipher ||
          t.verificationDoc2DriveCipher,
      ) },
  );
  await notifyUser({
    userId: t.userId,
    type: approved ? "TUTOR_VERIFIED" : "TUTOR_REJECTED",
    titleBn: approved
      ? "আপনার টিউটর যাচাই অনুমোদিত হয়েছে"
      : "আপনার টিউটর যাচাই প্রত্যাখ্যান করা হয়েছে",
    titleEn: approved
      ? "Your tutor verification was approved"
      : "Your tutor verification was rejected",
    bodyBn: approved
      ? hasPaidTime
        ? "প্রোফাইল এখন সবার জন্য খোলা।"
        : "এবার ফি প্যাকেজ চালু করলেই প্রোফাইল খুলবে।"
      : reason || undefined,
    bodyEn: approved
      ? hasPaidTime
        ? "Your profile is now public."
        : "Activate a fee package to go public."
      : reason || undefined,
    url: "/profile/tutor",
  }).catch(() => undefined);
  if (approved && hasPaidTime) {
    await notifyMatchesForTutor(profileId).catch(() => undefined);
  }
  return { ok: true };
}

export async function suspendTutor(
  profileId: string,
  reason: string,
  actorId: string | null,
  via: "admin" | "telegram",
): Promise<{ ok: boolean; error?: string }> {
  const row = await db.tutorProfile.findUnique({
    where: { id: profileId },
    select: { userId: true },
  });
  if (!row) return { ok: false, error: "Tutor not found" };
  await db.tutorProfile.update({
    where: { id: profileId },
    data: { status: "SUSPENDED", suspendedReason: reason || "Suspended by admin" },
  });
  await auditTutor(actorId, "tutor.suspend", "TutorProfile", profileId, {
    via,
    reason: reason || undefined,
  });
  await notifyUser({
    userId: (row as { userId: string }).userId,
    type: "TUTOR_REJECTED",
    titleBn: "আপনার টিউটর প্রোফাইল বন্ধ করা হয়েছে",
    titleEn: "Your tutor profile was suspended",
    bodyBn: reason || undefined,
    bodyEn: reason || undefined,
    url: "/profile/tutor",
  }).catch(() => undefined);
  return { ok: true };
}

export async function reactivateTutor(
  profileId: string,
  actorId: string | null,
): Promise<{ ok: boolean; error?: string }> {
  const row = await db.tutorProfile.findUnique({
    where: { id: profileId },
    select: { userId: true, verified: true, expiresAt: true },
  });
  if (!row) return { ok: false, error: "Tutor not found" };
  const t = row as unknown as {
    userId: string;
    verified: boolean;
    expiresAt: Date | null;
  };
  const hasPaidTime =
    t.expiresAt !== null && t.expiresAt.getTime() > Date.now();
  const status = t.verified && hasPaidTime ? "ACTIVE" : t.verified ? "PENDING" : "PENDING";
  await db.tutorProfile.update({
    where: { id: profileId },
    data: { status, suspendedReason: null },
  });
  await auditTutor(actorId, "tutor.reactivate", "TutorProfile", profileId);
  await notifyUser({
    userId: t.userId,
    type: "TUTOR_VERIFIED",
    titleBn: "আপনার টিউটর প্রোফাইল আবার চালু হয়েছে",
    titleEn: "Your tutor profile is active again",
    url: "/profile/tutor",
  }).catch(() => undefined);
  return { ok: true };
}

export async function removeTutor(
  profileId: string,
  actorId: string | null,
): Promise<{ ok: boolean; error?: string }> {
  const row = await db.tutorProfile.findUnique({
    where: { id: profileId },
    select: {
      userId: true,
      photoStorageKey: true,
      photoProviderId: true,
    },
  });
  if (!row) return { ok: false, error: "Tutor not found" };
  const t = row as unknown as {
    userId: string;
    photoStorageKey: string | null;
    photoProviderId: string | null;
  };
  await auditTutor(actorId, "tutor.remove", "TutorProfile", profileId, {
    userId: t.userId,
  });
  await db.tutorProfile.delete({ where: { id: profileId } });
  if (t.photoStorageKey) {
    await deleteObject(t.photoStorageKey, t.photoProviderId).catch(
      () => undefined,
    );
  }
  await notifyUser({
    userId: t.userId,
    type: "TUTOR_REJECTED",
    titleBn: "আপনার টিউটর প্রোফাইল সরানো হয়েছে",
    titleEn: "Your tutor profile was removed",
    url: "/profile",
  }).catch(() => undefined);
  return { ok: true };
}

/** Admin free access: by package or custom valid-until date.
 *  Works before the profile exists (grant row, applied later)
 *  and extends immediately when it does. */
export async function grantTutorFreeAccess(input: {
  userId: string;
  packageId?: string | null;
  validUntil?: Date | null;
  reason?: string;
  actorId: string | null;
}): Promise<
  | { ok: true; expiresAt: string | null; appliedNow: boolean }
  | { ok: false; error: string }
> {
  const user = await db.user.findUnique({
    where: { id: input.userId },
    select: { id: true },
  });
  if (!user) return { ok: false, error: "User not found" };
  let days = 0;
  let packageId: string | null = null;
  if (input.packageId) {
    const pkg = await db.tutorFeePackage.findUnique({
      where: { id: input.packageId },
      select: { id: true, days: true },
    });
    if (!pkg) return { ok: false, error: "Package not found" };
    days = (pkg as { days: number }).days;
    packageId = (pkg as { id: string }).id;
  } else if (input.validUntil) {
    if (input.validUntil.getTime() <= Date.now())
      return { ok: false, error: "Valid-until date must be in the future" };
    days = Math.max(
      1,
      Math.ceil((input.validUntil.getTime() - Date.now()) / 86400000),
    );
  } else {
    return { ok: false, error: "Choose a package or a valid-until date" };
  }
  const grant = await db.tutorFreeGrant.create({
    data: {
      userId: input.userId,
      days,
      packageId,
      validUntil: input.validUntil ?? null,
      grantedById: input.actorId,
      reason: input.reason || null,
    },
    select: { id: true },
  });
  const profile = await db.tutorProfile.findUnique({
    where: { userId: input.userId },
    select: { id: true },
  });
  let expiresAt: string | null = input.validUntil?.toISOString() ?? null;
  let appliedNow = false;
  if (profile) {
    const profileId = (profile as { id: string }).id;
    const result = input.validUntil
      ? await extendTutorAccessUntil(profileId, input.validUntil)
      : await extendTutorAccess(profileId, days);
    expiresAt = result.expiresAt.toISOString();
    appliedNow = true;
    await db.tutorFreeGrant.update({
      where: { id: (grant as { id: string }).id },
      data: { consumedAt: new Date() },
    });
    await db.tutorPayment.create({
      data: {
        userId: input.userId,
        tutorProfileId: profileId,
        amount: 0,
        packageDays: days,
        packagePrice: 0,
        kind: "FREE_GRANT",
        verifiedAt: new Date(),
      },
    });
    await notifyMatchesForTutor(profileId).catch(() => undefined);
  }
  await auditTutor(input.actorId, "tutor.free_grant", "User", input.userId, {
    days,
    packageId,
    validUntil: input.validUntil?.toISOString() ?? null,
    appliedNow,
    reason: input.reason || undefined,
  });
  await notifyUser({
    userId: input.userId,
    type: "TUTOR_VERIFIED",
    titleBn: "আপনাকে ফ্রি টিউটর অ্যাক্সেস দেওয়া হয়েছে",
    titleEn: "You received free tutor access",
    bodyBn: expiresAt
      ? `মেয়াদ: ${new Date(expiresAt).toLocaleDateString("bn-BD")}`
      : `${days} দিন`,
    bodyEn: expiresAt
      ? `Valid until ${new Date(expiresAt).toLocaleDateString("en-GB")}`
      : `${days} days`,
    url: "/profile/tutor",
  }).catch(() => undefined);
  return { ok: true, expiresAt, appliedNow };
}


/** Bulk free access for every eligible tutor: verified profiles
 *  that are ACTIVE or EXPIRED. Suspended, rejected and unverified
 *  profiles are excluded. Each tutor gets a grant record, a
 *  FREE_GRANT payment record, an extended expiry (from max(now,
 *  current expiry)) and a notification. Their own one-time free
 *  package stays untouched. */
export async function countBulkGrantEligible(): Promise<number> {
  return db.tutorProfile.count({
    where: { verified: true, status: { in: ["ACTIVE", "EXPIRED"] } },
  });
}

export async function grantAllTutorsFreeAccess(input: {
  days: number;
  reason?: string;
  actorId: string | null;
}): Promise<
  | { ok: true; granted: number }
  | { ok: false; error: string }
> {
  const days = Math.floor(input.days);
  if (!Number.isFinite(days) || days < 1 || days > 365)
    return { ok: false, error: "Days must be between 1 and 365" };
  const profiles = (await db.tutorProfile.findMany({
    where: { verified: true, status: { in: ["ACTIVE", "EXPIRED"] } },
    select: { id: true, userId: true, expiresAt: true },
    orderBy: { createdAt: "asc" },
  })) as { id: string; userId: string; expiresAt: Date | null }[];
  if (profiles.length === 0)
    return { ok: false, error: "No eligible tutor found" };
  const now = new Date();
  const reason = input.reason?.trim() || "Bulk free grant";
  await db.tutorFreeGrant.createMany({
    data: profiles.map((t) => ({
      userId: t.userId,
      days,
      grantedById: input.actorId,
      reason,
      consumedAt: now,
    })),
  });
  await db.tutorPayment.createMany({
    data: profiles.map((t) => ({
      userId: t.userId,
      tutorProfileId: t.id,
      amount: 0,
      packageDays: days,
      packagePrice: 0,
      kind: "FREE_GRANT" as const,
      verifiedAt: now,
    })),
  });
  // Expiry differs per tutor, so update in small parallel chunks.
  for (let i = 0; i < profiles.length; i += 50) {
    await Promise.all(
      profiles.slice(i, i + 50).map((t) => {
        const base =
          t.expiresAt && t.expiresAt.getTime() > now.getTime()
            ? t.expiresAt.getTime()
            : now.getTime();
        return db.tutorProfile.update({
          where: { id: t.id },
          data: {
            expiresAt: new Date(base + days * 86400000),
            status: "ACTIVE",
          },
        });
      }),
    );
  }
  await auditTutor(input.actorId, "tutor.free_grant_bulk", "TutorProfile", null, {
    days,
    granted: profiles.length,
    reason,
  });
  // Notify in chunks so a large tutor base does not burst push.
  for (let i = 0; i < profiles.length; i += 50) {
    await Promise.all(
      profiles.slice(i, i + 50).map((t) => {
        const base =
          t.expiresAt && t.expiresAt.getTime() > now.getTime()
            ? t.expiresAt.getTime()
            : now.getTime();
        const expiresAt = new Date(base + days * 86400000);
        return notifyUser({
          userId: t.userId,
          type: "TUTOR_VERIFIED",
          titleBn: `আপনি ${days} দিন ফ্রি টিউটর অ্যাক্সেস পেয়েছেন`,
          titleEn: `You received ${days} days of free tutor access`,
          bodyBn: `মেয়াদ: ${expiresAt.toLocaleDateString("bn-BD")}`,
          bodyEn: `Valid until ${expiresAt.toLocaleDateString("en-GB")}`,
          url: "/profile/tutor",
        }).catch(() => undefined);
      }),
    );
  }
  return { ok: true, granted: profiles.length };
}

export async function decideGuardianPost(
  requestId: string,
  approved: boolean,
  reason: string,
  actorId: string | null,
  via: "admin" | "telegram",
): Promise<{ ok: boolean; error?: string }> {
  const row = await db.guardianRequest.findUnique({
    where: { id: requestId },
    select: { guardianId: true, status: true },
  });
  if (!row) return { ok: false, error: "Post not found" };
  const g = row as { guardianId: string; status: string };
  if (g.status !== "REVIEW")
    return { ok: false, error: "A decision has already been made" };
  await db.guardianRequest.update({
    where: { id: requestId },
    data: approved
      ? { status: "APPROVED", reviewNote: null }
      : { status: "REJECTED", reviewNote: reason || "Rejected by admin" },
  });
  await auditTutor(
    actorId,
    approved ? "guardian.approve" : "guardian.reject",
    "GuardianRequest",
    requestId,
    { via, reason: reason || undefined },
  );
  await notifyUser({
    userId: g.guardianId,
    type: approved ? "TUTOR_MATCH" : "TUTOR_REJECTED",
    titleBn: approved
      ? "আপনার টিউটর চাওয়া পোস্ট অনুমোদিত হয়েছে"
      : "আপনার টিউটর চাওয়া পোস্ট প্রত্যাখ্যান করা হয়েছে",
    titleEn: approved
      ? "Your tutor-wanted post was approved"
      : "Your tutor-wanted post was rejected",
    bodyBn: approved ? undefined : reason || undefined,
    bodyEn: approved ? undefined : reason || undefined,
    url: approved ? `/tutors/wanted/${requestId}` : "/profile/guardian",
  }).catch(() => undefined);
  if (approved) {
    await notifyMatchesForGuardian(requestId).catch(() => undefined);
  }
  return { ok: true };
}
