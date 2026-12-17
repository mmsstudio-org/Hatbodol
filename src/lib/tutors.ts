// HatBadal — tutor module, server side.
// Module flag "tutors" (OFF by default) gates every surface.
// A profile is public only while ACTIVE + unexpired + isPublic. Payment is
// verified server-side only (existing payment-verify lib); a
// record is written only after API success, exactly like
// donations. Free promo (price 0) and admin free grants activate
// or extend the same expiry clock.

import db from "@/lib/db";
import {
  AREA_CHAIN_SELECT,
  locationParts,
  type AreaChainNode,
  type LocationParts,
} from "@/lib/location-display";
import { effectiveDisplayName } from "@/lib/display-name";
import { isModuleEnabled } from "@/lib/modules";
import {
  DEFAULT_TUTOR_PACKAGES,
  tutorMatchScore,
  type TutorFeePackage,
} from "@/lib/tutors-shared";

export const TUTOR_MODULE_KEY = "tutors";

export async function tutorsEnabled(): Promise<boolean> {
  return isModuleEnabled(TUTOR_MODULE_KEY);
}

/** Make sure the tutors flag row exists (OFF) even before the
 *  seed runs, so Admin > Modules can switch it on. Never flips
 *  an existing row. Books stays locked ON in its own row. */
export async function ensureTutorModuleFlag(): Promise<void> {
  await db.moduleFlag
    .upsert({
      where: { key: TUTOR_MODULE_KEY },
      update: {},
      create: {
        key: TUTOR_MODULE_KEY,
        labelBn: "টিউটর",
        labelEn: "Tutors",
        isEnabled: false,
        isLocked: false,
      },
    })
    .catch(() => undefined);
}

/** Table-backed fee packages (admin CRUD). Defaults are created
 *  once when the table is empty; price 0 is a free promo.
 *  Each default is upserted by its stable key, never blindly
 *  created: the old count-then-createMany raced when two
 *  requests saw an empty table at the same time, and both
 *  inserted the full 30/60/90 set. The unique key now makes
 *  the losing upsert a no-op (or a caught conflict). A table
 *  with any rows is left alone, so an admin-deleted default
 *  is not resurrected on read; seed handles cleanup. */
export async function ensureTutorPackages(): Promise<void> {
  const count = await db.tutorFeePackage.count().catch(() => -1);
  if (count !== 0) return;
  for (const p of DEFAULT_TUTOR_PACKAGES) {
    await db.tutorFeePackage
      .upsert({
        where: { key: p.key as string },
        update: {},
        create: {
          key: p.key,
          nameBn: p.nameBn ?? `${p.days} days`,
          nameEn: p.nameEn ?? `${p.days} days`,
          days: p.days,
          price: p.price,
          isActive: true,
          sortOrder: p.sortOrder ?? 0,
        },
      })
      .catch(() => undefined);
  }
}

export async function getTutorPackages(
  includeInactive = false,
): Promise<TutorFeePackage[]> {
  await ensureTutorPackages();
  const rows = await db.tutorFeePackage.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { days: "asc" }],
  });
  return rows as TutorFeePackage[];
}

export async function auditTutor(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string | null,
  details?: Record<string, unknown>,
): Promise<void> {
  await db.auditLog
    .create({
      data: {
        actorId,
        action,
        entityType,
        entityId,
        details: (details ?? undefined) as never,
      },
    })
    .catch(() => undefined);
}

/** Lazy expiry: ACTIVE profiles past expiresAt become EXPIRED.
 *  Called on tutor reads so no cron is required for correctness. */
export async function expireTutors(): Promise<void> {
  await db.tutorProfile
    .updateMany({
      where: { status: "ACTIVE", expiresAt: { lt: new Date() } },
      data: { status: "EXPIRED" },
    })
    .catch(() => undefined);
}

export interface TutorUserLite {
  id: string;
  firstName: string | null;
  displayName: string | null;
  name: string | null;
  image: string | null;
  phone: string | null;
  phoneVerifiedAt: Date | null;
  email?: string | null;
}

export const TUTOR_USER_SELECT = {
  id: true,
  firstName: true,
  displayName: true,
  name: true,
  image: true,
  phone: true,
  phoneVerifiedAt: true,
} as const;

export interface TutorProfileRow {
  id: string;
  userId: string;
  subjects: string[];
  classes: string[];
  areaIds: string[];
  online: boolean;
  university: string | null;
  department: string | null;
  experienceYears: number;
  salaryMin: number;
  salaryMax: number;
  daysPerWeek: number;
  note: string;
  photoUrl: string | null;
  contactPublic: boolean;
  isAvailable: boolean;
  isPublic: boolean;
  status: string;
  expiresAt: Date | null;
  verified: boolean;
  verifiedAt: Date | null;
  verificationSubmittedAt: Date | null;
  verificationRejectReason: string | null;
  rejectReason: string | null;
  suspendedReason: string | null;
  reportCount: number;
  viewCount: number;
  createdAt: Date;
  updatedAt: Date;
  user: TutorUserLite;
}

export async function areaNames(
  areaIds: string[],
): Promise<Map<string, LocationParts>> {
  const ids = [...new Set(areaIds.filter(Boolean))];
  if (ids.length === 0) return new Map();
  const rows = await db.addressNode.findMany({
    where: { id: { in: ids } },
    select: { id: true, ...AREA_CHAIN_SELECT },
  });
  return new Map(
    (rows as ({ id: string } & AreaChainNode)[])
      .map((r) => [r.id, locationParts(r)] as const)
      .filter((e): e is [string, LocationParts] => e[1] !== null),
  );
}

/** Public DTO. Phone leaves the server only when revealContact
 *  is true (public toggle, owner/admin, or accepted request). */
export function tutorDto(
  row: TutorProfileRow,
  areas: Map<string, LocationParts>,
  revealContact: boolean,
) {
  return {
    id: row.id,
    userId: row.userId,
    name: effectiveDisplayName(row.user) || "Tutor",
    image: row.photoUrl || row.user.image,
    subjects: row.subjects,
    classes: row.classes,
    areas: row.areaIds
      .map((id) => {
        const a = areas.get(id);
        return a
          ? {
              id,
              nameBn: a.areaBn,
              nameEn: a.areaEn,
              upazilaBn: a.upazilaBn,
              upazilaEn: a.upazilaEn,
              districtBn: a.districtBn,
              districtEn: a.districtEn,
            }
          : null;
      })
      .filter(Boolean),
    online: row.online,
    university: row.university,
    department: row.department,
    experienceYears: row.experienceYears,
    salaryMin: row.salaryMin,
    salaryMax: row.salaryMax,
    daysPerWeek: row.daysPerWeek,
    note: row.note,
    contactPublic: row.contactPublic,
    contactPhone: revealContact ? row.user.phone : null,
    phoneVerified: Boolean(row.user.phoneVerifiedAt),
    isAvailable: row.isAvailable,
    isPublic: row.isPublic,
    status: row.status,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    verified: row.verified,
    createdAt: row.createdAt.toISOString(),
  };
}

export type TutorDto = ReturnType<typeof tutorDto>;

/** Extend the expiry clock from max(now, current expiry) and
 *  activate when the profile is verified. Unverified profiles
 *  keep the paid time banked in expiresAt until approval. */
export async function extendTutorAccess(
  profileId: string,
  days: number,
): Promise<{ expiresAt: Date; status: string }> {
  const row = await db.tutorProfile.findUnique({
    where: { id: profileId },
    select: { expiresAt: true, verified: true, status: true },
  });
  if (!row) throw new Error("Tutor profile not found");
  const r = row as {
    expiresAt: Date | null;
    verified: boolean;
    status: string;
  };
  const base =
    r.expiresAt && r.expiresAt.getTime() > Date.now()
      ? r.expiresAt.getTime()
      : Date.now();
  const expiresAt = new Date(base + days * 86400000);
  const status =
    r.status === "SUSPENDED" || r.status === "REJECTED"
      ? r.status
      : r.verified
        ? "ACTIVE"
        : "PENDING";
  await db.tutorProfile.update({
    where: { id: profileId },
    data: { expiresAt, status: status as never },
  });
  return { expiresAt, status };
}

/** Set expiry to at least the given date (custom valid-until
 *  free grants). Never shortens an existing longer expiry. */
export async function extendTutorAccessUntil(
  profileId: string,
  validUntil: Date,
): Promise<{ expiresAt: Date; status: string }> {
  const row = await db.tutorProfile.findUnique({
    where: { id: profileId },
    select: { expiresAt: true, verified: true, status: true },
  });
  if (!row) throw new Error("Tutor profile not found");
  const r = row as { expiresAt: Date | null; verified: boolean; status: string };
  const expiresAt =
    r.expiresAt && r.expiresAt.getTime() > validUntil.getTime()
      ? r.expiresAt
      : validUntil;
  const status =
    r.status === "SUSPENDED" || r.status === "REJECTED"
      ? r.status
      : r.verified
        ? "ACTIVE"
        : "PENDING";
  await db.tutorProfile.update({
    where: { id: profileId },
    data: { expiresAt, status: status as never },
  });
  return { expiresAt, status };
}

/** Apply any unconsumed admin free grants for a user to their
 *  profile (grants can be given before the profile exists). */
export async function applyFreeGrants(
  userId: string,
  profileId: string,
): Promise<number> {
  const grants = await db.tutorFreeGrant.findMany({
    where: { userId, consumedAt: null },
    orderBy: { createdAt: "asc" },
  });
  let applied = 0;
  for (const g of grants as {
    id: string;
    days: number;
    validUntil: Date | null;
  }[]) {
    if (g.validUntil && g.validUntil.getTime() > Date.now()) {
      await extendTutorAccessUntil(profileId, g.validUntil);
    } else if (!g.validUntil) {
      await extendTutorAccess(profileId, g.days);
    }
    await db.tutorFreeGrant.update({
      where: { id: g.id },
      data: { consumedAt: new Date() },
    });
    await db.tutorPayment.create({
      data: {
        userId,
        tutorProfileId: profileId,
        amount: 0,
        packageDays: g.days,
        packagePrice: 0,
        kind: "FREE_GRANT",
        verifiedAt: new Date(),
      },
    });
    applied += g.days;
  }
  return applied;
}

export interface GuardianRow {
  id: string;
  guardianId: string;
  classLevel: string;
  subjects: string[];
  areaId: string | null;
  online: boolean;
  salaryMin: number;
  salaryMax: number;
  daysPerWeek: number;
  note: string;
  status: string;
  expiresAt: Date | null;
  createdAt: Date;
  guardian: TutorUserLite;
  area: ({ id: string } & AreaChainNode) | null;
}

export function guardianDto(row: GuardianRow, revealContact: boolean) {
  return {
    id: row.id,
    guardianId: row.guardianId,
    guardianName: effectiveDisplayName(row.guardian) || "Guardian",
    guardianImage: row.guardian.image,
    guardianPhone: revealContact ? row.guardian.phone : null,
    classLevel: row.classLevel,
    subjects: row.subjects,
    area: row.area
      ? {
          id: row.area.id,
          nameBn: row.area.nameBn,
          nameEn: row.area.nameEn,
          upazilaBn: locationParts(row.area)?.upazilaBn ?? null,
          upazilaEn: locationParts(row.area)?.upazilaEn ?? null,
          districtBn: locationParts(row.area)?.districtBn ?? null,
          districtEn: locationParts(row.area)?.districtEn ?? null,
        }
      : null,
    online: row.online,
    salaryMin: row.salaryMin,
    salaryMax: row.salaryMax,
    daysPerWeek: row.daysPerWeek,
    note: row.note,
    status: row.status,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export const GUARDIAN_INCLUDE = {
  guardian: { select: TUTOR_USER_SELECT },
  area: { select: { id: true, ...AREA_CHAIN_SELECT } },
} as const;

/** Matching tutors for one guardian post, best score first. */
export async function matchingTutorsForGuardian(
  guardian: {
    subjects: string[];
    classLevel: string;
    areaId: string | null;
    online: boolean;
  },
  limit = 6,
): Promise<(TutorDto & { score: number })[]> {
  await expireTutors();
  const rows = await db.tutorProfile.findMany({
    where: {
      status: "ACTIVE",
      isPublic: true,
      expiresAt: { gt: new Date() },
      OR: [
        { subjects: { hasSome: guardian.subjects } },
        { classes: { has: guardian.classLevel } },
      ],
    },
    include: { user: { select: TUTOR_USER_SELECT } },
    orderBy: [{ isAvailable: "desc" }, { createdAt: "desc" }],
    take: 60,
  });
  const list = rows as unknown as TutorProfileRow[];
  const areas = await areaNames(list.flatMap((r) => r.areaIds));
  return list
    .map((r) => ({
      ...tutorDto(r, areas, r.contactPublic),
      score: tutorMatchScore(r, guardian),
    }))
    .filter((t) => t.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Matching guardian posts for one tutor profile. */
export async function matchingGuardiansForTutor(
  tutor: {
    subjects: string[];
    classes: string[];
    areaIds: string[];
    online: boolean;
  },
  limit = 6,
) {
  const rows = await db.guardianRequest.findMany({
    where: {
      status: "APPROVED",
      OR: [
        { subjects: { hasSome: tutor.subjects } },
        { classLevel: { in: tutor.classes } },
      ],
    },
    include: GUARDIAN_INCLUDE,
    orderBy: { createdAt: "desc" },
    take: 60,
  });
  const list = rows as unknown as GuardianRow[];
  return list
    .map((r) => ({
      ...guardianDto(r, false),
      score: tutorMatchScore(tutor, r),
    }))
    .filter((g) => g.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Notify both sides about fresh matches (in-app + push via
 *  notifyUser, respecting preferences). Best-effort, capped. */
export async function notifyMatchesForGuardian(
  guardianRequestId: string,
): Promise<void> {
  try {
    const row = await db.guardianRequest.findUnique({
      where: { id: guardianRequestId },
      include: GUARDIAN_INCLUDE,
    });
    if (!row) return;
    const g = row as unknown as GuardianRow;
    const matches = await matchingTutorsForGuardian(g, 5);
    if (matches.length === 0) return;
    const { notifyUser } = await import("@/lib/push");
    await notifyUser({
      userId: g.guardianId,
      type: "TUTOR_MATCH",
      titleBn: "আপনার জন্য মিলে যাওয়া টিউটর পাওয়া গেছে",
      titleEn: "Matching tutors found for you",
      bodyBn: `${matches.length} জন টিউটর আপনার চাহিদার সাথে মেলে`,
      bodyEn: `${matches.length} tutor(s) match your request`,
      url: "/tutors/wanted",
    }).catch(() => undefined);
    for (const m of matches) {
      await notifyUser({
        userId: m.userId,
        type: "TUTOR_MATCH",
        titleBn: "নতুন টিউটর চাওয়া পোস্ট আপনার সাথে মেলে",
        titleEn: "A new tutor-wanted post matches you",
        bodyBn: g.note || undefined,
        bodyEn: g.note || undefined,
        url: "/profile/tutor",
      }).catch(() => undefined);
    }
  } catch {
    // Matching notifications never break the post itself.
  }
}

export async function notifyMatchesForTutor(
  tutorProfileId: string,
): Promise<void> {
  try {
    const row = await db.tutorProfile.findUnique({
      where: { id: tutorProfileId },
      include: { user: { select: TUTOR_USER_SELECT } },
    });
    if (!row) return;
    const t = row as unknown as TutorProfileRow;
    if (t.status !== "ACTIVE" || !t.isPublic) return;
    const matches = await matchingGuardiansForTutor(t, 5);
    if (matches.length === 0) return;
    const { notifyUser } = await import("@/lib/push");
    await notifyUser({
      userId: t.userId,
      type: "TUTOR_MATCH",
      titleBn: "আপনার সাথে মিলে যাওয়া টিউটর চাওয়া পোস্ট আছে",
      titleEn: "Tutor-wanted posts match your profile",
      bodyBn: `${matches.length}টি পোস্ট দেখুন`,
      bodyEn: `See ${matches.length} matching post(s)`,
      url: "/profile/tutor",
    }).catch(() => undefined);
    for (const m of matches) {
      await notifyUser({
        userId: m.guardianId,
        type: "TUTOR_MATCH",
        titleBn: "নতুন টিউটর আপনার চাহিদার সাথে মেলে",
        titleEn: "A new tutor matches your request",
        bodyBn: effectiveDisplayName(t.user) || undefined,
        bodyEn: effectiveDisplayName(t.user) || undefined,
        url: "/tutors/wanted",
      }).catch(() => undefined);
    }
  } catch {
    // Best-effort only.
  }
}
