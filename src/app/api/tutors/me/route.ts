// GET /api/tutors/me — my tutor dashboard: profile (or null),
// packages, payment methods, contact requests received,
// applications sent, matching guardian posts, payments.
// PUT /api/tutors/me — create or update my tutor profile.
import { after } from "next/server";
import db from "@/lib/db";
import { guardJsonMutation } from "@/lib/request-guard";
import { getDonationMethods } from "@/lib/donation-methods";
import { isPaymentVerificationAvailable } from "@/lib/payment-verify";
import { markStoredFilesAttached, ownedStoredFile } from "@/lib/storage";
import {
  parseTutorProfileInput,
  tutorErr,
  tutorModuleGate,
  tutorRateLimit,
  tutorSessionUser,
} from "@/lib/tutor-api";
import {
  GUARDIAN_INCLUDE,
  TUTOR_USER_SELECT,
  applyFreeGrants,
  areaNames,
  auditTutor,
  expireTutors,
  getTutorPackages,
  guardianDto,
  matchingGuardiansForTutor,
  notifyMatchesForTutor,
  tutorDto,
  type GuardianRow,
  type TutorProfileRow,
} from "@/lib/tutors";

export async function GET(request: Request) {
  void request;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const user = await tutorSessionUser();
  if (!user) return tutorErr("Unauthorized", 401);
  await expireTutors();
  const [row, packages, methods, verifyAvailable, account] = await Promise.all([
    db.tutorProfile.findUnique({
      where: { userId: user.id },
      include: { user: { select: TUTOR_USER_SELECT } },
    }),
    getTutorPackages(),
    getDonationMethods().catch(() => []),
    isPaymentVerificationAvailable().catch(() => false),
    db.user.findUnique({
      where: { id: user.id },
      select: { phone: true, phoneVerifiedAt: true },
    }),
  ]);
  const profile = row as unknown as TutorProfileRow | null;
  let contactRequests: unknown[] = [];
  let applications: unknown[] = [];
  let matches: unknown[] = [];
  let payments: unknown[] = [];
  if (profile) {
    const [contacts, apps, pays] = await Promise.all([
      db.tutorContactRequest.findMany({
        where: { tutorProfileId: profile.id },
        include: { guardian: { select: TUTOR_USER_SELECT } },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      db.tutorApplication.findMany({
        where: { tutorProfileId: profile.id },
        include: { guardianRequest: { include: GUARDIAN_INCLUDE } },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      db.tutorPayment.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);
    contactRequests = (
      contacts as unknown as {
        id: string; note: string; status: string; createdAt: Date;
        guardian: TutorProfileRow["user"];
      }[]
    ).map((c) => ({
      id: c.id,
      note: c.note,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
      guardianName: c.guardian.displayName || c.guardian.firstName || c.guardian.name || "Guardian",
      guardianImage: c.guardian.image,
      guardianPhone: c.status === "ACCEPTED" ? c.guardian.phone : null,
    }));
    applications = (
      apps as unknown as {
        id: string; note: string; status: string; createdAt: Date;
        guardianRequest: GuardianRow;
      }[]
    ).map((a) => ({
      id: a.id,
      note: a.note,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
      guardianRequest: guardianDto(a.guardianRequest, a.status === "ACCEPTED"),
    }));
    payments = pays;
    if (profile.status === "ACTIVE") {
      matches = await matchingGuardiansForTutor(profile, 6);
    }
  }
  const areas = profile ? await areaNames(profile.areaIds) : new Map();
  const acc = account as { phone: string | null; phoneVerifiedAt: Date | null } | null;
  return Response.json({
    profile: profile
      ? {
          ...tutorDto(profile, areas, true),
          verificationSubmittedAt: profile.verificationSubmittedAt?.toISOString() ?? null,
          verificationRejectReason: profile.verificationRejectReason,
          rejectReason: profile.rejectReason,
          suspendedReason: profile.suspendedReason,
          hasVerificationDoc: Boolean(profile.verificationSubmittedAt && !profile.verified),
          verificationDocCount: [
            (row as Record<string, unknown>).verificationDocCipher,
            (row as Record<string, unknown>).verificationDocDriveCipher,
            (row as Record<string, unknown>).verificationDoc2Cipher,
            (row as Record<string, unknown>).verificationDoc2DriveCipher,
          ].filter(Boolean).length,
        }
      : null,
    packages,
    paymentMethods: methods.filter((m) => m.number?.trim()),
    paymentVerifyAvailable: verifyAvailable,
    accountPhone: acc?.phone ?? null,
    accountPhoneVerified: Boolean(acc?.phoneVerifiedAt),
    contactRequests,
    applications,
    matches,
    payments,
  });
}

export async function PUT(request: Request) {
  const guard = guardJsonMutation(request);
  if (guard) return guard;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const user = await tutorSessionUser();
  if (!user) return tutorErr("Unauthorized", 401);
  const limited = await tutorRateLimit(request, user.id);
  if (limited) return limited;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return tutorErr("Invalid JSON", 400);
  }
  const parsed = parseTutorProfileInput(body);
  if (!parsed.ok) return tutorErr(parsed.error, 400);
  const data = parsed.data;
  // Areas must be real address nodes.
  if (data.areaIds.length > 0) {
    const found = await db.addressNode.count({
      where: { id: { in: data.areaIds } },
    });
    if (found !== data.areaIds.length)
      return tutorErr("এলাকা ঠিক নয় / Area is not valid", 400);
  }
  // Uploaded photo: trust only the server's own StoredFile record.
  let photoUrl = data.photoUrl;
  let photoProviderId: string | null = null;
  let photoSizeBytes: number | null = null;
  if (data.photoStorageKey) {
    const owned = await ownedStoredFile(data.photoStorageKey, user.id);
    if (!owned) return tutorErr("ছবি পাওয়া যায়নি / Photo upload not found", 400);
    photoUrl = owned.url;
    photoProviderId = owned.providerId;
    photoSizeBytes = owned.sizeBytes;
  } else if (photoUrl) {
    // Upload only: a photo URL is accepted only when it is the
    // already-saved one (including an older Drive photo).
    const existing = await db.tutorProfile.findUnique({
      where: { userId: user.id },
      select: { photoUrl: true },
    });
    if (!existing || (existing as { photoUrl: string | null }).photoUrl !== photoUrl)
      return tutorErr(
        "নিজের ছবি আপলোড করুন, Drive লিংক চলবে না / Upload your photo; Drive links are not accepted",
        400,
      );
  }
  const existing = await db.tutorProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, status: true },
  });
  const fields = {
    subjects: data.subjects,
    classes: data.classes,
    areaIds: data.areaIds,
    online: data.online,
    university: data.university,
    department: data.department,
    experienceYears: data.experienceYears,
    salaryMin: data.salaryMin,
    salaryMax: data.salaryMax,
    daysPerWeek: data.daysPerWeek,
    note: data.note,
    photoUrl,
    photoStorageKey: data.photoStorageKey,
    photoProviderId,
    photoSizeBytes,
    contactPublic: data.contactPublic,
    isAvailable: data.isAvailable,
  };
  let profileId: string;
  if (existing) {
    profileId = (existing as { id: string }).id;
    await db.tutorProfile.update({ where: { id: profileId }, data: fields });
    await auditTutor(user.id, "tutor.update", "TutorProfile", profileId);
  } else {
    const created = await db.tutorProfile.create({
      data: { userId: user.id, ...fields },
      select: { id: true },
    });
    profileId = (created as { id: string }).id;
    await auditTutor(user.id, "tutor.create", "TutorProfile", profileId);
    // Admin free grants given before the profile existed apply now.
    await applyFreeGrants(user.id, profileId).catch(() => 0);
  }
  if (data.photoStorageKey) {
    await markStoredFilesAttached({
      keys: [data.photoStorageKey],
      attachedType: "TutorProfile",
      attachedId: profileId,
      uploadedById: user.id,
    });
  }
  after(async () => {
    await notifyMatchesForTutor(profileId);
  });
  return Response.json({ ok: true, id: profileId });
}
