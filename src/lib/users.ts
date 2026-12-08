// HatBodol — user admin data access.
// Searchable user list for Admin > Users. Role changes are Super
// Admin only (see src/lib/permissions.ts); this file only performs
// the change, the route handler gates who may call it.

import db from "@/lib/db";
import type { AppRole } from "@/lib/permissions";

export async function searchUsers(query: string, page = 1, perPage = 20) {
  const where = query
    ? {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          { phone: { contains: query, mode: "insensitive" } },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    db.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        firstName: true,
        email: true,
        phone: true,
        role: true,
        verificationLevel: true,
        confirmedDeals: true,
        suspended: true,
        createdAt: true,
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
