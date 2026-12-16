// HatBodol — user admin data access.
// Searchable user list for Admin > Users. Role changes are Super
// Admin only (see src/lib/permissions.ts); this file only performs
// the change, the route handler gates who may call it.

import db from "@/lib/db";
import {
  AREA_CHAIN_SELECT,
  locationParts,
  type AreaChainNode,
} from "@/lib/location-display";
import { isEnvSuperAdminEmail } from "@/lib/super-admin";
import type { AppRole } from "@/lib/permissions";
import {
  effectiveFullName,
  firstTokenOf,
} from "@/lib/display-name";

export type UserFilter =
  | "all"
  | "phone_verified"
  | "phone_unverified"
  | "suspended"
  | "admin";

export async function searchUsers(
  query: string,
  page = 1,
  perPage = 20,
  filter: UserFilter = "all",
) {
  const q = query.trim();
  const where: Record<string, unknown> = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { displayName: { contains: q, mode: "insensitive" } },
          { firstName: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { phone: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};
  if (filter === "phone_verified") {
    where.phoneVerifiedAt = { not: null };
  } else if (filter === "phone_unverified") {
    where.phoneVerifiedAt = null;
  } else if (filter === "suspended") {
    where.suspended = true;
  } else if (filter === "admin") {
    where.role = { in: ["ADMIN", "SUPER_ADMIN"] };
  }
  const [items, total] = await Promise.all([
    db.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        firstName: true, displayName: true,
        image: true,
        email: true,
        phone: true,
        phoneVerifiedAt: true,
        totpEnabled: true,
        role: true,
        confirmedDeals: true,
        suspended: true,
        suspendedReason: true,
        suspendedAt: true,
        areaId: true,
        createdAt: true,
        area: { select: AREA_CHAIN_SELECT },
        _count: { select: { listings: true, proposals: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.user.count({ where }),
  ]);
  return { items, total, page, perPage, totalPages: Math.ceil(total / perPage) };
}

export async function setUserRole(
  userId: string,
  role: AppRole,
  actorId: string,
) {
  // The env Super Admin can never be demoted, by anyone.
  if (role !== "SUPER_ADMIN") {
    const target = (await db.user.findUnique({
      where: { id: userId },
      select: { email: true },
    })) as { email: string | null } | null;
    if (isEnvSuperAdminEmail(target?.email)) {
      throw new Error("env_super_admin_protected");
    }
  }
  const updated = await db.user.update({
    where: { id: userId },
    data: { role },
  });
  await db.auditLog.create({
    data: {
      actorId,
      action: "user.role.change",
      entityType: "User",
      entityId: userId,
      details: { role },
    },
  });
  return updated;
}

export class SuspendedError extends Error {
  reason: string | null;
  code = "suspended";
  constructor(reason: string | null) {
    super(
      reason
        ? `আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে: ${reason} / Your account is suspended: ${reason}`
        : "আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে / Your account is suspended",
    );
    this.name = "SuspendedError";
    this.reason = reason;
  }
}

export const SUSPENDED_MESSAGES = {
  bn: "আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে, তাই এই কাজটি করা যাবে না।",
  en: "Your account is suspended, so this action is not allowed.",
};

/** Throws SuspendedError when the user is suspended. Posting and
 *  proposing check this server-side; browsing and signing in stay
 *  open so the user can read the admin note. */
export async function assertNotSuspended(userId: string): Promise<void> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { suspended: true, suspendedReason: true },
  });
  const u = user as {
    suspended: boolean;
    suspendedReason: string | null;
  } | null;
  if (u?.suspended) throw new SuspendedError(u.suspendedReason);
}

async function recordPenalty(
  userId: string,
  actorId: string,
  action: "SUSPEND" | "UNSUSPEND" | "WARN" | "NOTE_EDIT",
  note: string | null,
  previousNote: string | null = null,
) {
  await db.userPenaltyHistory.create({
    data: { userId, actorId, action, note, previousNote },
  });
}

/** Suspend with a required reason. History row + audit + the
 *  user is notified with the note (in-app always; push follows
 *  the master toggle, category always). */
export async function suspendUser(
  userId: string,
  reason: string,
  actorId: string,
) {
  const clean = reason.trim().slice(0, 500);
  if (!clean) throw new Error("reason_required");
  // The env Super Admin can never be suspended, by anyone.
  const target = (await db.user.findUnique({
    where: { id: userId },
    select: { email: true },
  })) as { email: string | null } | null;
  if (isEnvSuperAdminEmail(target?.email)) {
    throw new Error("env_super_admin_protected");
  }
  const updated = await db.user.update({
    where: { id: userId },
    data: {
      suspended: true,
      suspendedReason: clean,
      suspendedAt: new Date(),
      suspendedById: actorId,
    },
  });
  await recordPenalty(userId, actorId, "SUSPEND", clean);
  await db.auditLog.create({
    data: {
      actorId,
      action: "user.suspend",
      entityType: "User",
      entityId: userId,
      details: { reason: clean },
    },
  });
  const { notifyUser } = await import("@/lib/push");
  await notifyUser({
    userId,
    type: "REPORT_UPDATE",
    pref: "always",
    titleBn: "আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে",
    titleEn: "Your account has been suspended",
    bodyBn: `কারণ: ${clean}`,
    bodyEn: `Reason: ${clean}`,
    url: "/profile",
  }).catch(() => undefined);
  return updated;
}

export async function restoreUser(
  userId: string,
  actorId: string,
  note?: string,
) {
  const clean = note?.trim().slice(0, 500) || null;
  const updated = await db.user.update({
    where: { id: userId },
    data: {
      suspended: false,
      suspendedReason: null,
      suspendedAt: null,
      suspendedById: null,
    },
  });
  await recordPenalty(userId, actorId, "UNSUSPEND", clean);
  await db.auditLog.create({
    data: {
      actorId,
      action: "user.restore",
      entityType: "User",
      entityId: userId,
      details: clean ? { note: clean } : undefined,
    },
  });
  const { notifyUser } = await import("@/lib/push");
  await notifyUser({
    userId,
    type: "REPORT_UPDATE",
    pref: "always",
    titleBn: "আপনার অ্যাকাউন্ট আবার চালু হয়েছে",
    titleEn: "Your account is active again",
    bodyBn: clean,
    bodyEn: clean,
    url: "/profile",
  }).catch(() => undefined);
  return updated;
}

/** Warn without suspending. Recorded in penalty history and
 *  sent to the user as a notification. */
export async function warnUser(
  userId: string,
  note: string,
  actorId: string,
) {
  const clean = note.trim().slice(0, 500);
  if (!clean) throw new Error("reason_required");
  await recordPenalty(userId, actorId, "WARN", clean);
  await db.auditLog.create({
    data: {
      actorId,
      action: "user.warn",
      entityType: "User",
      entityId: userId,
      details: { note: clean },
    },
  });
  const { notifyUser } = await import("@/lib/push");
  await notifyUser({
    userId,
    type: "REPORT_UPDATE",
    pref: "always",
    titleBn: "অ্যাডমিনের সতর্কবার্তা",
    titleEn: "A warning from the admin team",
    bodyBn: clean,
    bodyEn: clean,
    url: "/notifications",
  }).catch(() => undefined);
}

/** Edit the current suspension note. The old note stays in
 *  history; nothing is erased. */
export async function editSuspendNote(
  userId: string,
  note: string,
  actorId: string,
) {
  const clean = note.trim().slice(0, 500);
  if (!clean) throw new Error("reason_required");
  const current = await db.user.findUnique({
    where: { id: userId },
    select: { suspended: true, suspendedReason: true },
  });
  const c = current as {
    suspended: boolean;
    suspendedReason: string | null;
  } | null;
  if (!c?.suspended) throw new Error("not_suspended");
  await db.user.update({
    where: { id: userId },
    data: { suspendedReason: clean },
  });
  await recordPenalty(userId, actorId, "NOTE_EDIT", clean, c.suspendedReason);
  await db.auditLog.create({
    data: {
      actorId,
      action: "user.suspend_note_edit",
      entityType: "User",
      entityId: userId,
      details: { note: clean, previousNote: c.suspendedReason },
    },
  });
  const { notifyUser } = await import("@/lib/push");
  await notifyUser({
    userId,
    type: "REPORT_UPDATE",
    pref: "always",
    titleBn: "বন্ধের কারণ হালনাগাদ হয়েছে",
    titleEn: "Your suspension note was updated",
    bodyBn: `কারণ: ${clean}`,
    bodyEn: `Reason: ${clean}`,
    url: "/profile",
  }).catch(() => undefined);
}

export async function penaltyHistory(userId: string, take = 50) {
  const rows = await db.userPenaltyHistory.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      action: true,
      note: true,
      previousNote: true,
      createdAt: true,
      actor: {
        select: { name: true, firstName: true, displayName: true, email: true },
      },
    },
  });
  return (
    rows as {
      id: string;
      action: string;
      note: string | null;
      previousNote: string | null;
      createdAt: Date;
      actor: {
        name: string | null;
        firstName: string | null;
        displayName?: string | null;
        email: string | null;
      } | null;
    }[]
  ).map((r) => ({
    id: r.id,
    action: r.action,
    note: r.note,
    previousNote: r.previousNote,
    createdAt: r.createdAt.toISOString(),
    actorName: r.actor
      ? effectiveFullName(r.actor) || r.actor.email || null
      : null,
  }));
}

/** Public profile data: no email, no phone, no address. */
export async function getPublicProfile(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      firstName: true, displayName: true,
      image: true,
      phoneVerifiedAt: true,
      confirmedDeals: true,
      supporter: true,
      createdAt: true,
      area: { select: AREA_CHAIN_SELECT },
      _count: {
        select: {
          listings: { where: { status: "ACTIVE" } },
        },
      },
    },
  });
  if (!user) return null;
  const u = user as {
    id: string;
    name: string | null;
    firstName: string | null;
    displayName?: string | null;
    image: string | null;
    phoneVerifiedAt: Date | null;
    confirmedDeals: number;
    supporter: boolean;
    createdAt: Date;
    area: AreaChainNode | null;
    _count: { listings: number };
  };
  const [sold, reserved, totalListings] = await Promise.all([
    db.listing.count({
      where: {
        sellerId: userId,
        status: { in: ["SOLD", "ASSUMED_SOLD"] as never },
      },
    }),
    db.listing.count({ where: { sellerId: userId, status: "RESERVED" } }),
    db.listing.count({
      where: {
        sellerId: userId,
        status: {
          in: ["ACTIVE", "RESERVED", "SOLD", "ASSUMED_SOLD"] as never,
        },
      },
    }),
  ]);
  return {
    id: u.id,
    name: effectiveFullName(u),
    firstName: firstTokenOf(effectiveFullName(u)) ?? u.firstName,
    image: u.image,
    phoneVerified: Boolean(u.phoneVerifiedAt),
    // confirmedDeals is incremented on sale completion; fall back
    // to the real sold count so older or assumed sales still show.
    confirmedDeals: Math.max(u.confirmedDeals, sold),
    supporter: u.supporter,
    createdAt: u.createdAt.toISOString(),
    areaBn: u.area?.nameBn ?? null,
    areaEn: u.area?.nameEn ?? null,
    upazilaBn: locationParts(u.area)?.upazilaBn ?? null,
    upazilaEn: locationParts(u.area)?.upazilaEn ?? null,
    districtBn: locationParts(u.area)?.districtBn ?? null,
    districtEn: locationParts(u.area)?.districtEn ?? null,
    activeListings: u._count.listings,
    reservedListings: reserved,
    soldListings: sold,
    totalListings,
  };
}

/** Own profile: real user row plus deal counts for the stats cards. */
export async function getMyProfile(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      firstName: true, displayName: true,
      email: true,
      image: true,
      phone: true,
      phoneVerifiedAt: true,
      role: true,
      supporter: true,
      confirmedDeals: true,
      createdAt: true,
      nameChangedAt: true,
      areaChangedAt: true,
      suspended: true,
      suspendedReason: true,
      suspendedAt: true,
      area: { select: AREA_CHAIN_SELECT },
    },
  });
  if (!user) return null;
  const [sold, bought, favoritesTotal] = await Promise.all([
    db.listing.count({ where: { sellerId: userId, status: "SOLD" } }),
    db.proposal.count({ where: { buyerId: userId, status: "DONE" } }),
    db.favorite.count({ where: { userId } }),
  ]);
  return { user, sold, bought, favoritesTotal };
}
