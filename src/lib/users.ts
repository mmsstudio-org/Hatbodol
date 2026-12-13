// HatBodol — user admin data access.
// Searchable user list for Admin > Users. Role changes are Super
// Admin only (see src/lib/permissions.ts); this file only performs
// the change, the route handler gates who may call it.

import db from "@/lib/db";
import type { AppRole } from "@/lib/permissions";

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
        firstName: true,
        image: true,
        email: true,
        phone: true,
        phoneVerifiedAt: true,
        role: true,
        confirmedDeals: true,
        suspended: true,
        createdAt: true,
        area: { select: { nameBn: true, nameEn: true } },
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

export async function suspendUser(
  userId: string,
  reason: string,
  actorId: string,
) {
  const updated = await db.user.update({
    where: { id: userId },
    data: { suspended: true, suspendedReason: reason },
  });
  await db.auditLog.create({
    data: {
      actorId,
      action: "user.suspend",
      entityType: "User",
      entityId: userId,
      details: { reason },
    },
  });
  return updated;
}

export async function restoreUser(userId: string, actorId: string) {
  const updated = await db.user.update({
    where: { id: userId },
    data: { suspended: false, suspendedReason: null },
  });
  await db.auditLog.create({
    data: {
      actorId,
      action: "user.restore",
      entityType: "User",
      entityId: userId,
    },
  });
  return updated;
}

/** Public profile data: no email, no phone, no address. */
export async function getPublicProfile(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      firstName: true,
      image: true,
      phoneVerifiedAt: true,
      confirmedDeals: true,
      supporter: true,
      createdAt: true,
      area: { select: { nameBn: true, nameEn: true } },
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
    image: string | null;
    phoneVerifiedAt: Date | null;
    confirmedDeals: number;
    supporter: boolean;
    createdAt: Date;
    area: { nameBn: string; nameEn: string } | null;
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
    name: u.name,
    firstName: u.firstName,
    image: u.image,
    phoneVerified: Boolean(u.phoneVerifiedAt),
    // confirmedDeals is incremented on sale completion; fall back
    // to the real sold count so older or assumed sales still show.
    confirmedDeals: Math.max(u.confirmedDeals, sold),
    supporter: u.supporter,
    createdAt: u.createdAt.toISOString(),
    areaBn: u.area?.nameBn ?? null,
    areaEn: u.area?.nameEn ?? null,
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
      firstName: true,
      email: true,
      image: true,
      phone: true,
      phoneVerifiedAt: true,
      role: true,
      supporter: true,
      confirmedDeals: true,
      createdAt: true,
      area: { select: { nameBn: true, nameEn: true } },
    },
  });
  if (!user) return null;
  const [sold, bought, favorites, favoritesTotal] = await Promise.all([
    db.listing.count({ where: { sellerId: userId, status: "SOLD" } }),
    db.proposal.count({ where: { buyerId: userId, status: "DONE" } }),
    db.favorite.findMany({
      where: { userId },
      include: {
        listing: {
          include: {
            category: true,
            area: true,
            seller: {
              select: {
                id: true,
                name: true,
                firstName: true,
                image: true,
                phoneVerifiedAt: true,
                confirmedDeals: true,
              },
            },
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
            _count: { select: { proposals: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    db.favorite.count({ where: { userId } }),
  ]);
  return { user, sold, bought, favorites, favoritesTotal };
}
