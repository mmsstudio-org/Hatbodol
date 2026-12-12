// HatBodol — one dynamic role. Super Admin only (fix batch 4).
// PATCH /api/admin/roles/[id] { labelBn?, labelEn?, permissions? }
//   Edits labels and/or replaces the permission set. Sensitive:
//   needs the 15-minute TOTP window. Audit-logged as role.update.
// DELETE /api/admin/roles/[id]
//   Deletes the role and every assignment (cascade). The system
//   Moderator role cannot be deleted. Sensitive: TOTP window.
//   Audit-logged as role.delete.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { cleanPermissionKeys, ensurePermissionRows } from "@/lib/roles";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  const { id } = await params;
  let body: { labelBn?: unknown; labelEn?: unknown; permissions?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const role = await db.dynamicRole.findUnique({ where: { id } });
  if (!role) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const data: { labelBn?: string; labelEn?: string } = {};
  if (body.labelBn !== undefined) {
    const v = typeof body.labelBn === "string" ? body.labelBn.trim() : "";
    if (!v || v.length > 60) {
      return Response.json({ error: "labelBn is required (max 60)" }, { status: 400 });
    }
    data.labelBn = v;
  }
  if (body.labelEn !== undefined) {
    const v = typeof body.labelEn === "string" ? body.labelEn.trim() : "";
    if (!v || v.length > 60) {
      return Response.json({ error: "labelEn is required (max 60)" }, { status: 400 });
    }
    data.labelEn = v;
  }
  let permissions: string[] | null = null;
  if (body.permissions !== undefined) {
    permissions = cleanPermissionKeys(body.permissions);
    if (!permissions) {
      return Response.json({ error: "unknown permission key" }, { status: 400 });
    }
  }
  if (Object.keys(data).length > 0) {
    await db.dynamicRole.update({ where: { id }, data });
  }
  if (permissions) {
    const permissionIds = await ensurePermissionRows();
    await db.rolePermission.deleteMany({ where: { roleId: id } });
    if (permissions.length > 0) {
      await db.rolePermission.createMany({
        data: permissions.map((p) => ({
          roleId: id,
          permissionId: permissionIds[p],
        })),
      });
    }
  }
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "role.update",
      entityType: "DynamicRole",
      entityId: id,
      details: {
        key: (role as { key: string }).key,
        ...(data.labelBn ? { labelBn: data.labelBn } : {}),
        ...(data.labelEn ? { labelEn: data.labelEn } : {}),
        ...(permissions ? { permissions } : {}),
      },
    },
  });
  return Response.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  const { id } = await params;
  const role = await db.dynamicRole.findUnique({ where: { id } });
  if (!role) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  if ((role as { isSystem: boolean }).isSystem) {
    return Response.json(
      { error: "The system role cannot be deleted" },
      { status: 400 },
    );
  }
  await db.dynamicRole.delete({ where: { id } });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "role.delete",
      entityType: "DynamicRole",
      entityId: id,
      details: { key: (role as { key: string }).key },
    },
  });
  return Response.json({ ok: true });
}
