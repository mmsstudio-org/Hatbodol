// HatBodol — users assigned to one dynamic role. Super Admin only
// (fix batch 4).
// GET /api/admin/roles/[id]/users?page=1&perPage=10 — assigned
//   users, paginated.
// POST /api/admin/roles/[id]/users { userId } — assign. Sensitive
//   (changes access): 15-minute TOTP window. Audit role.assign.
// DELETE /api/admin/roles/[id]/users { userId } — unassign.
//   Sensitive: TOTP window. Audit role.unassign.

import { adminSession, pageParams, sensitiveGate } from "@/lib/admin-guard";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";

async function roleOr404(id: string) {
  const role = await db.dynamicRole.findUnique({ where: { id } });
  return role as { id: string; key: string } | null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const role = await roleOr404(id);
  if (!role) return Response.json({ error: "Not found" }, { status: 404 });
  const { page, perPage } = pageParams(request, 10);
  const [rows, total] = await Promise.all([
    db.userRole.findMany({
      where: { roleId: id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            firstName: true, displayName: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.userRole.count({ where: { roleId: id } }),
  ]);
  const items = (
    rows as unknown as Array<{
      createdAt: Date;
      user: {
        id: string;
        name: string | null;
        firstName: string | null;
        email: string | null;
        role: string;
      };
    }>
  ).map((r) => ({
    id: r.user.id,
    name: effectiveDisplayName(r.user) || r.user.email || "",
    email: r.user.email,
    role: r.user.role,
    assignedAt: r.createdAt.toISOString(),
  }));
  return Response.json({
    items,
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}

async function readUserId(request: Request): Promise<string | null> {
  try {
    const body = (await request.json()) as { userId?: unknown };
    return typeof body.userId === "string" && body.userId
      ? body.userId
      : null;
  } catch {
    return null;
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  const { id } = await params;
  const role = await roleOr404(id);
  if (!role) return Response.json({ error: "Not found" }, { status: 404 });
  const userId = await readUserId(request);
  if (!userId) {
    return Response.json({ error: "userId is required" }, { status: 400 });
  }
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });
  await db.userRole.upsert({
    where: { userId_roleId: { userId, roleId: id } },
    update: {},
    create: { userId, roleId: id, assignedById: gate.session.user.id },
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "role.assign",
      entityType: "DynamicRole",
      entityId: id,
      details: { key: role.key, userId },
    },
  });
  return Response.json({ ok: true });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  const { id } = await params;
  const role = await roleOr404(id);
  if (!role) return Response.json({ error: "Not found" }, { status: 404 });
  const userId = await readUserId(request);
  if (!userId) {
    return Response.json({ error: "userId is required" }, { status: 400 });
  }
  await db.userRole.deleteMany({ where: { userId, roleId: id } });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "role.unassign",
      entityType: "DynamicRole",
      entityId: id,
      details: { key: role.key, userId },
    },
  });
  return Response.json({ ok: true });
}
