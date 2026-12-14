// HatBodol — one system notice from the admin panel.
// PATCH /api/admin/notifications/[id] — full edit (same payload
//   as publish, minus push), or { pinned: boolean } to pin/unpin.
// DELETE /api/admin/notifications/[id] — remove the notice and
//   its read rows. Both sensitive (TOTP window), audit-logged.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { toNoticeDto } from "@/lib/system-notices";
import {
  noticeExpiresAt,
  validateNotice,
} from "@/lib/system-notices-shared";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.notifications" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const existing = await db.systemNotice.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Notice not found" }, { status: 404 });
  }
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;

  // Pin toggle only.
  if (typeof body.pinned === "boolean" && body.titleBn === undefined) {
    const updated = await db.systemNotice.update({
      where: { id },
      data: { pinned: body.pinned },
      include: { _count: { select: { reads: true } } },
    });
    await db.auditLog.create({
      data: {
        actorId: gate.session.user.id,
        action: body.pinned ? "notice.pin" : "notice.unpin",
        entityType: "SystemNotice",
        entityId: id,
        details: {},
      },
    });
    return Response.json({ ok: true, notice: toNoticeDto(updated as never) });
  }

  const validated = validateNotice(body);
  if ("error" in validated) {
    return Response.json({ error: validated.error }, { status: 400 });
  }
  const input = validated.value;
  const updated = await db.systemNotice.update({
    where: { id },
    data: {
      titleBn: input.titleBn,
      titleEn: input.titleEn,
      bodyBn: input.bodyBn,
      bodyEn: input.bodyEn,
      link: input.link,
      audience: input.audience,
      pinned: input.pinned,
      expiresAt: noticeExpiresAt(input.expiryDays),
    },
    include: { _count: { select: { reads: true } } },
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "notice.edit",
      entityType: "SystemNotice",
      entityId: id,
      details: { audience: input.audience, pinned: input.pinned },
    },
  });
  return Response.json({ ok: true, notice: toNoticeDto(updated as never) });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.notifications" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const existing = await db.systemNotice.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Notice not found" }, { status: 404 });
  }
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  await db.systemNotice.delete({ where: { id } });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "notice.delete",
      entityType: "SystemNotice",
      entityId: id,
      details: { titleEn: (existing as { titleEn: string }).titleEn },
    },
  });
  return Response.json({ ok: true });
}
