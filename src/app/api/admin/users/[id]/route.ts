// HatBodol — admin actions on one user.
// PATCH /api/admin/users/[id]
//   { action: "role", role: "USER" | "ADMIN" | "SUPER_ADMIN" }
//     Super Admin only.
//   { action: "suspend", reason: string } — Admin / Super Admin.
//   { action: "restore" } — Admin / Super Admin.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { restoreUser, setUserRole, suspendUser } from "@/lib/users";

const ROLES = ["USER", "ADMIN", "SUPER_ADMIN"] as const;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.users" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: { action?: unknown; role?: unknown; reason?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const target = await db.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });
  if (!target) {
    return Response.json({ error: "user not found" }, { status: 404 });
  }
  const actorId = gate.session.user.id;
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
    if (isLastSuperAdmin) {
      return Response.json(
        { error: "the last Super Admin cannot be suspended" },
        { status: 400 },
      );
    }
    const reason =
      typeof body.reason === "string" && body.reason.trim()
        ? body.reason.trim().slice(0, 500)
        : "suspended by admin";
    await suspendUser(id, reason, actorId);
    return Response.json({ ok: true, suspended: true });
  }
  if (body.action === "restore") {
    await restoreUser(id, actorId);
    return Response.json({ ok: true, suspended: false });
  }
  return Response.json({ error: "unknown action" }, { status: 400 });
}
