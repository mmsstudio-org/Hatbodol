// HatBodol — admin actions on one user.
// PATCH /api/admin/users/[id]
//   { action: "role", role: "USER" | "ADMIN" | "SUPER_ADMIN" }
//     Super Admin only.
//   { action: "suspend", reason: string } — reason required.
//   { action: "restore", note?: string }
//   { action: "warn", reason: string } — warning, no suspension.
//   { action: "note_edit", reason: string } — edit suspension note.
//   { action: "edit_profile", displayName?, areaId? } — admin edit,
//     bypasses the name/area cooldowns.
// GET /api/admin/users/[id] — penalty history for the user card.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import {
  editSuspendNote,
  penaltyHistory,
  restoreUser,
  setUserRole,
  suspendUser,
  warnUser,
} from "@/lib/users";
import { validateDisplayName } from "@/lib/display-name";
import { isEnvSuperAdminEmail } from "@/lib/super-admin";

const ROLES = ["USER", "ADMIN", "SUPER_ADMIN"] as const;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.users" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: {
    action?: unknown;
    role?: unknown;
    reason?: unknown;
    note?: unknown;
    displayName?: unknown;
    areaId?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const target = await db.user.findUnique({
    where: { id },
    select: { id: true, role: true, email: true },
  });
  if (!target) {
    return Response.json({ error: "user not found" }, { status: 404 });
  }
  const actorId = gate.session.user.id;
  const targetIsEnvSuperAdmin = isEnvSuperAdminEmail(
    (target as { email?: string | null }).email,
  );
  const isLastSuperAdmin =
    target.role === "SUPER_ADMIN" &&
    (await db.user.count({
      where: { role: "SUPER_ADMIN", suspended: false },
    })) <= 1;
  if (body.action === "role") {
    if (gate.session.role !== "SUPER_ADMIN") {
      return Response.json({ error: "Super Admin only" }, { status: 403 });
    }
    if (typeof body.role !== "string" || !(ROLES as readonly string[]).includes(body.role)) {
      return Response.json({ error: "invalid role" }, { status: 400 });
    }
    if (id === actorId && body.role !== "SUPER_ADMIN") {
      return Response.json(
        { error: "you cannot demote yourself" },
        { status: 400 },
      );
    }
    if (targetIsEnvSuperAdmin && body.role !== "SUPER_ADMIN") {
      return Response.json(
        {
          error:
            "এই সুপার অ্যাডমিন সার্ভার কনফিগারেশনে ঠিক করা, তাকে নামানো যাবে না। / This Super Admin is fixed in server configuration and cannot be demoted.",
          code: "env_super_admin_protected",
        },
        { status: 403 },
      );
    }
    if (isLastSuperAdmin && body.role !== "SUPER_ADMIN") {
      return Response.json(
        { error: "the last Super Admin cannot be demoted" },
        { status: 400 },
      );
    }
    await setUserRole(id, body.role as (typeof ROLES)[number], actorId);
    return Response.json({ ok: true, role: body.role });
  }
  if (body.action === "suspend") {
    if (id === actorId) {
      return Response.json(
        { error: "you cannot suspend yourself" },
        { status: 400 },
      );
    }
    if (targetIsEnvSuperAdmin) {
      return Response.json(
        {
          error:
            "এই সুপার অ্যাডমিন সার্ভার কনফিগারেশনে ঠিক করা, তাকে বন্ধ করা যাবে না। / This Super Admin is fixed in server configuration and cannot be suspended.",
          code: "env_super_admin_protected",
        },
        { status: 403 },
      );
    }
    if (isLastSuperAdmin) {
      return Response.json(
        { error: "the last Super Admin cannot be suspended" },
        { status: 400 },
      );
    }
    const reason =
      typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";
    if (!reason) {
      return Response.json(
        {
          error:
            "বন্ধের কারণ লিখুন। / A suspension reason is required.",
          code: "reason_required",
        },
        { status: 400 },
      );
    }
    await suspendUser(id, reason, actorId);
    return Response.json({ ok: true, suspended: true });
  }
  if (body.action === "restore") {
    await restoreUser(
      id,
      actorId,
      typeof body.note === "string" ? body.note : undefined,
    );
    return Response.json({ ok: true, suspended: false });
  }
  if (body.action === "warn" || body.action === "note_edit") {
    const reason =
      typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";
    if (!reason) {
      return Response.json(
        { error: "কারণ লিখুন। / A note is required.", code: "reason_required" },
        { status: 400 },
      );
    }
    try {
      if (body.action === "warn") await warnUser(id, reason, actorId);
      else await editSuspendNote(id, reason, actorId);
    } catch (e) {
      if ((e as Error).message === "not_suspended") {
        return Response.json(
          { error: "user is not suspended" },
          { status: 400 },
        );
      }
      throw e;
    }
    return Response.json({ ok: true });
  }
  if (body.action === "edit_profile") {
    // Admin edit bypasses name/area cooldowns, but does not stamp
    // them: the user's own next change is judged from their last
    // own change, not the admin's fix.
    const data: Record<string, unknown> = {};
    if (body.displayName !== undefined) {
      if (body.displayName === null || body.displayName === "") {
        data.displayName = null;
      } else if (typeof body.displayName === "string") {
        const check = validateDisplayName(body.displayName);
        if (!check.ok) {
          return Response.json(
            { error: "invalid display name", code: check.error },
            { status: 400 },
          );
        }
        data.displayName = check.name;
      }
    }
    if (body.areaId !== undefined) {
      if (body.areaId === null || body.areaId === "") {
        data.areaId = null;
      } else if (typeof body.areaId === "string") {
        const area = await db.addressNode.findUnique({
          where: { id: body.areaId },
          select: { id: true },
        });
        if (!area) {
          return Response.json({ error: "unknown area" }, { status: 400 });
        }
        data.areaId = body.areaId;
      }
    }
    if (Object.keys(data).length === 0) {
      return Response.json({ error: "nothing to edit" }, { status: 400 });
    }
    await db.user.update({ where: { id }, data });
    await db.auditLog.create({
      data: {
        actorId,
        action: "user.admin_edit",
        entityType: "User",
        entityId: id,
        details: { fields: Object.keys(data) },
      },
    });
    return Response.json({ ok: true });
  }
  return Response.json({ error: "unknown action" }, { status: 400 });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.users" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const history = await penaltyHistory(id);
  return Response.json({ history });
}
