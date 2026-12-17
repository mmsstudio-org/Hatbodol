// HatBadal — admin notifications panel, system notices.
// GET /api/admin/notifications — every notice, newest first,
//   with read counts and push history. Permission
//   admin.notifications (grantable via dynamic roles).
// POST /api/admin/notifications — publish a notice; the push
//   toggle sends it to the audience. Sensitive action: needs the
//   15-minute TOTP window. Audit-logged.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { createNotice, toNoticeDto } from "@/lib/system-notices";
import { validateNotice } from "@/lib/system-notices-shared";

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.notifications" });
  if (!gate.ok) return gate.response;
  void new URL(request.url).searchParams.get("t");
  const rows = await db.systemNotice.findMany({
    include: { _count: { select: { reads: true } } },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  return Response.json({
    items: rows.map((row) => toNoticeDto(row as never)),
  });
}

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "admin.notifications" });
  if (!gate.ok) return gate.response;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const validated = validateNotice(body);
  if ("error" in validated) {
    return Response.json({ error: validated.error }, { status: 400 });
  }
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  const { notice, push } = await createNotice(
    validated.value,
    gate.session.user.id,
  );
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "notice.publish",
      entityType: "SystemNotice",
      entityId: notice.id,
      details: {
        audience: notice.audience,
        pinned: notice.pinned,
        push: validated.value.sendPush,
        pushSent: push?.sent ?? null,
        pushError: push?.error ?? null,
      },
    },
  });
  return Response.json({ ok: true, notice, push });
}
