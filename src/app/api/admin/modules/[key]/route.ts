// HatBodol — toggle one module flag.
// PATCH /api/admin/modules/[key]
//   { isEnabled: boolean } — Admin / Super Admin. Books is locked
//   ON and cannot be turned off, enforced here on the server.
//   { scope: "ALL_AREAS" | "SELECTED_AREAS" } — per-module area
//   scope. Picking which areas is a later step; the scope value
//   itself is stored now.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const gate = await adminSession({ permission: "admin.modules" });
  if (!gate.ok) return gate.response;
  const { key } = await params;
  let body: { isEnabled?: unknown; scope?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const row = await db.moduleFlag.findUnique({
    where: { key },
    select: { key: true, isLocked: true },
  });
  if (!row) {
    return Response.json({ error: "module not found" }, { status: 404 });
  }
  const r = row as { key: string; isLocked: boolean };
  const data: Record<string, unknown> = {};
  const actions: string[] = [];
  if (body.isEnabled !== undefined) {
    if (typeof body.isEnabled !== "boolean") {
      return Response.json({ error: "isEnabled must be boolean" }, { status: 400 });
    }
    if (r.key === "books" && body.isEnabled === false) {
      return Response.json(
        { error: "books is locked on and cannot be turned off" },
        { status: 400 },
      );
    }
    if (r.isLocked && body.isEnabled === false) {
      return Response.json(
        { error: "this module is locked on" },
        { status: 400 },
      );
    }
    data.isEnabled = body.isEnabled;
    actions.push("module.toggle");
  }
  if (body.scope !== undefined) {
    if (body.scope !== "ALL_AREAS" && body.scope !== "SELECTED_AREAS") {
      return Response.json(
        { error: "scope must be ALL_AREAS or SELECTED_AREAS" },
        { status: 400 },
      );
    }
    data.scope = body.scope;
    actions.push("module.scope");
  }
  if (Object.keys(data).length === 0) {
    return Response.json({ error: "nothing to change" }, { status: 400 });
  }
  const updated = await db.moduleFlag.update({ where: { key }, data });
  const u = updated as { isEnabled: boolean; scope: string };
  for (const action of actions) {
    await db.auditLog.create({
      data: {
        actorId: gate.session.user.id,
        action,
        entityType: "ModuleFlag",
        entityId: key,
        details:
          action === "module.toggle"
            ? { isEnabled: u.isEnabled }
            : { scope: u.scope },
      },
    });
  }
  return Response.json({
    ok: true,
    key,
    isEnabled: u.isEnabled,
    scope: u.scope,
  });
}
