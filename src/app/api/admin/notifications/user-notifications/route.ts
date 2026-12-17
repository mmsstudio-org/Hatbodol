// HatBadal — admin view of one user's personal notifications.
// GET /api/admin/notifications/user-notifications?q= — search
//   users by name, email or phone (max 20, with counts).
// GET ...?userId=&page= — that user's personal notifications.
// DELETE ...?notificationId= — delete one personal notification.
//   Sensitive (TOTP window), audit-logged.
// Permission admin.notifications throughout.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { toNotification } from "@/lib/shop";

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.notifications" });
  if (!gate.ok) return gate.response;
  const sp = new URL(request.url).searchParams;
  const userId = sp.get("userId");
  if (userId) {
    const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
    const perPage = 20;
    const where = { userId };
    const [items, total, user] = await Promise.all([
      db.notification.findMany({
        where,
        include: { listing: { select: { slug: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      db.notification.count({ where }),
      db.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, displayName: true, email: true, image: true },
      }),
    ]);
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }
    return Response.json({
      user,
      items: items.map((n) => toNotification(n as never)),
      total,
      page,
      perPage,
      totalPages: Math.ceil(total / perPage),
    });
  }
  const q = (sp.get("q") ?? "").trim();
  const users = await db.user.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { displayName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
          ],
        }
      : {},
    select: {
      id: true,
      name: true,
      displayName: true,
      email: true,
      image: true,
      _count: { select: { notifications: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return Response.json({ users });
}

export async function DELETE(request: Request) {
  const gate = await adminSession({ permission: "admin.notifications" });
  if (!gate.ok) return gate.response;
  const notificationId = new URL(request.url).searchParams.get(
    "notificationId",
  );
  if (!notificationId) {
    return Response.json(
      { error: "notificationId is required" },
      { status: 400 },
    );
  }
  const existing = await db.notification.findUnique({
    where: { id: notificationId },
    select: { id: true, userId: true, type: true },
  });
  if (!existing) {
    return Response.json(
      { error: "Notification not found" },
      { status: 404 },
    );
  }
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  await db.notification.delete({ where: { id: notificationId } });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "notification.delete",
      entityType: "Notification",
      entityId: notificationId,
      details: {
        userId: (existing as { userId: string }).userId,
        type: (existing as { type: string }).type,
      },
    },
  });
  return Response.json({ ok: true });
}
