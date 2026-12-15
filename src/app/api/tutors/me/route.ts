// GET /api/tutors/me — my tutor dashboard: profile (or null),
// packages, payment methods, contact requests received,
// applications sent, matching guardian posts, payments.
// PUT /api/tutors/me — create or update my tutor profile.
import { after } from "next/server";
import db from "@/lib/db";
import { guardJsonMutation } from "@/lib/request-guard";
import { getDonationMethods } from "@/lib/donation-methods";
import { getSetting, toBool } from "@/lib/site-settings";
import { isPaymentVerificationAvailable } from "@/lib/payment-verify";
import { markStoredFilesAttached, ownedStoredFile } from "@/lib/storage";
import {
  parseTutorProfileInput,
  tutorErr,
  tutorModuleGate,
  tutorRateLimit,
  tutorSessionUser,
} from "@/lib/tutor-api";
import { notifyTutorPendingTelegram } from "@/lib/tutor-telegram";
import { phonePostingBlocked } from "@/lib/phone";
import { isAcceptedTutorPhotoUrl } from "@/lib/tutors-shared";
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
    if (profile.status === "ACTIVE" && profile.isPublic) {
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
  const [existing, account] = await Promise.all([
    db.tutorProfile.findUnique({
      where: { userId: user.id },
      select: {
        id: true, status: true, verified: true, subjects: true,
        classes: true, university: true, department: true,
        experienceYears: true, photoUrl: true, photoStorageKey: true,
        photoProviderId: true, photoSizeBytes: true,
      },
    }),
    db.user.findUnique({
      where: { id: user.id },
      select: { image: true },
    }),
  ]);
  const accountImage =
    (account as { image: string | null } | null)?.image ?? null;
  // Uploaded photo: trust only the server's own StoredFile record.
  let photoUrl = data.photoUrl;
  let photoStorageKey = data.photoStorageKey;
  let photoProviderId: string | null = null;
  let photoSizeBytes: number | null = null;
  if (data.photoStorageKey) {
    const owned = await ownedStoredFile(data.photoStorageKey, user.id);
    if (!owned) return tutorErr("ছবি পাওয়া যায়নি / Photo upload not found", 400);
    photoUrl = owned.url;
    photoProviderId = owned.providerId;
    photoSizeBytes = owned.sizeBytes;
  } else if (photoUrl) {
    // No fresh upload: accept only the already-saved tutor photo
    // (including an older Drive photo) or exactly the user's
    // Google account image, which the form prefills as the
    // default. Drive and other external links stay rejected.
    const saved = existing as {
      photoUrl: string | null;
      photoStorageKey: string | null;
      photoProviderId: string | null;
      photoSizeBytes: number | null;
    } | null;
    if (!isAcceptedTutorPhotoUrl(photoUrl, saved?.photoUrl ?? null, accountImage))
      return tutorErr(
        "নিজের ছবি আপলোড করুন অথবা Google account-এর ছবি রাখুন। Drive বা অন্য লিংক চলবে না / Upload your photo or keep your Google account photo. Drive and other links are not accepted",
        400,
      );
    if (saved && photoUrl === saved.photoUrl && saved.photoStorageKey) {
      // Unchanged uploaded photo: keep its storage record linked.
      photoStorageKey = saved.photoStorageKey;
      photoProviderId = saved.photoProviderId;
      photoSizeBytes = saved.photoSizeBytes;
    }
  }
  // Sensitive changes on a verified profile go back to pending
  // review: subjects, classes, university, department, experience,
  // photo. Salary, areas, note, availability, contact stay live.
  // Creating a tutor profile is posting: required + unverified
  // blocks it. Editing an existing profile stays open.
  if (!existing && (await phonePostingBlocked(user.id))) {
    return tutorErr(
      "টিউটর প্রোফাইল খুলতে আগে ফোন নম্বর যাচাই করুন। প্রোফাইলের ফোন কার্ড থেকে SMS কোড দিয়ে যাচাই করা যাবে। / Verify your phone number before creating a tutor profile. You can verify with an SMS code from the phone card on your profile.",
      403,
    );
  }
  const ex = existing as unknown as {
    subjects: string[]; classes: string[]; university: string | null;
    department: string | null; experienceYears: number;
    photoUrl: string | null; photoStorageKey: string | null;
    verified: boolean; status: string;
  } | null;
  const sameList = (a: string[], b: string[]) =>
    [...a].sort().join(",") === [...b].sort().join(",");
  const changed: string[] = [];
  if (ex?.verified) {
    if (!sameList(ex.subjects, data.subjects)) changed.push("subjects");
    if (!sameList(ex.classes, data.classes)) changed.push("classes");
    if ((ex.university ?? "") !== (data.university ?? "")) changed.push("university");
    if ((ex.department ?? "") !== (data.department ?? "")) changed.push("department");
    if (ex.experienceYears !== data.experienceYears) changed.push("experience");
    // Compare the visible photo: with no uploaded photo the
    // Google account image already shows, so saving that same
    // image is not a photo change and needs no re-review.
    if ((ex.photoUrl || accountImage) !== (photoUrl || accountImage))
      changed.push("photo");
  }
  const sensitiveReview = toBool(
    await getSetting<unknown>("TECHNICAL", "tutor_sensitive_change_requires_review", true),
  );
  const reviewChanged = sensitiveReview ? changed : [];
  if (reviewChanged.length > 0 && body.confirmSensitiveChange !== true) {
    return Response.json(
      {
        error:
          "এই পরিবর্তনে প্রোফাইল আবার যাচাইয়ে যাবে / This change sends your profile back for review",
        code: "sensitive_change_confirm",
        changed,
      },
      { status: 409 },
    );
  }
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
    photoStorageKey,
    photoProviderId,
    photoSizeBytes,
    contactPublic: data.contactPublic,
    isAvailable: data.isAvailable,
    isPublic: data.isPublic,
    ...(reviewChanged.length > 0
      ? {
          status: "PENDING" as never,
          verified: false,
          verificationSubmittedAt: new Date(),
          verificationRejectReason: null,
          rejectReason: null,
        }
      : {}),
  };
  let profileId: string;
  if (existing) {
    profileId = (existing as { id: string }).id;
    await db.tutorProfile.update({ where: { id: profileId }, data: fields });
    await auditTutor(user.id, "tutor.update", "TutorProfile", profileId);
    if (reviewChanged.length > 0) {
      await auditTutor(user.id, "tutor.sensitive_change", "TutorProfile", profileId, { changed });
      // Old photo becomes an orphan; cleanup cron deletes it.
      if (changed.includes("photo") && ex?.photoStorageKey && ex.photoStorageKey !== photoStorageKey) {
        await db.storedFile.updateMany({
          where: { key: ex.photoStorageKey },
          data: { status: "PENDING", attachedType: null, attachedId: null, attachedAt: null },
        }).catch(() => null);
      }
    }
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
  if (!sensitiveReview && changed.includes("photo") && ex?.photoStorageKey && ex.photoStorageKey !== photoStorageKey) {
    await db.storedFile.updateMany({
      where: { key: ex.photoStorageKey },
      data: { status: "PENDING", attachedType: null, attachedId: null, attachedAt: null },
    }).catch(() => null);
  }
  after(async () => {
    if (reviewChanged.length > 0) await notifyTutorPendingTelegram(profileId);
    else if (data.isPublic) await notifyMatchesForTutor(profileId);
  });
  return Response.json({ ok: true, id: profileId, pendingReview: reviewChanged.length > 0, changed });
}
