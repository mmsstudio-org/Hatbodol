// HatBodol — dynamic role management API. Super Admin only
// (fix batch 4): role management is never grantable by a role.
// GET /api/admin/roles — every role with permission keys and
//   assigned-user counts, plus the full permission catalogue with
//   labels for the editor toggles.
// POST /api/admin/roles { labelBn, labelEn, key?, permissions }
//   Creates a role. key defaults to a slug of labelEn. Creating a
//   role is a sensitive action: it needs the 15-minute TOTP window
//   (403 needTwoFactor; the client shows the code modal and
//   retries). Audit-logged as role.create.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { PERMISSIONS, PERMISSION_LABELS } from "@/lib/permissions";
import {
  cleanPermissionKeys,
  ensurePermissionRows,
  listDynamicRoles,
} from "@/lib/roles";

const KEY_RE = /^[a-z][a-z0-9_-]{1,39}$/;

function slugify(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export async function GET() {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  await ensurePermissionRows();
  const roles = await listDynamicRoles();
  return Response.json({
    roles,
    permissions: PERMISSIONS.map((key) => ({
      key,
      labelBn: PERMISSION_LABELS[key][0],
      labelEn: PERMISSION_LABELS[key][1],
    })),
  });
}

export async function POST(request: Request) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  let body: {
    labelBn?: unknown;
    labelEn?: unknown;
    key?: unknown;
    permissions?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const labelBn = typeof body.labelBn === "string" ? body.labelBn.trim() : "";
  const labelEn = typeof body.labelEn === "string" ? body.labelEn.trim() : "";
  if (!labelBn || !labelEn || labelBn.length > 60 || labelEn.length > 60) {
    return Response.json(
      { error: "labelBn and labelEn are required (max 60 characters)" },
      { status: 400 },
    );
  }
  const key =
    typeof body.key === "string" && body.key.trim()
      ? body.key.trim().toLowerCase()
      : slugify(labelEn);
  if (!KEY_RE.test(key)) {
    return Response.json(
      { error: "key must start with a letter and use a-z, 0-9, - or _" },
      { status: 400 },
    );
  }
  const permissions = cleanPermissionKeys(body.permissions ?? []);
  if (!permissions) {
    return Response.json({ error: "unknown permission key" }, { status: 400 });
  }
  const existing = await db.dynamicRole.findUnique({ where: { key } });
  if (existing) {
    return Response.json(
      { error: "A role with this key already exists" },
      { status: 409 },
    );
  }
  const permissionIds = await ensurePermissionRows();
  const created = await db.dynamicRole.create({
    data: {
      key,
      labelBn,
      labelEn,
      permissions: {
        create: permissions.map((p) => ({
          permissionId: permissionIds[p],
        })),
      },
    },
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "role.create",
      entityType: "DynamicRole",
      entityId: (created as { id: string }).id,
      details: { key, labelBn, labelEn, permissions },
    },
  });
  return Response.json(
    { ok: true, id: (created as { id: string }).id, key },
    { status: 201 },
  );
}
