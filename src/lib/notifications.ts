// HatBadal — notification data access (Phase 2).
// Listing notifications are created by the proposal / listing libs;
// this file only reads them and marks them read.

import db from "@/lib/db";

export async function listNotifications(
  userId: string,
  page = 1,
  perPage = 20,
) {
  const where = { userId };
  const [items, total, unread] = await Promise.all([
    db.notification.findMany({
      where,
      include: { listing: { select: { slug: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.notification.count({ where }),
    db.notification.count({ where: { userId, isRead: false } }),
  ]);
  return {
    items,
    total,
    unread,
    page,
    perPage,
    totalPages: Math.ceil(total / perPage),
  };
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
) {
  const row = await db.notification.findUnique({
    where: { id: notificationId },
  });
  if (!row || (row as { userId: string }).userId !== userId) {
    throw new Error("Notification not found");
  }
  return db.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
}

export async function markAllNotificationsRead(userId: string) {
  return db.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}
