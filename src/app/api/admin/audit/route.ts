// HatBodol — admin audit log API.
// GET /api/admin/audit?page=1&perPage=20&kind=all&range=7
//   Admin / Super Admin only. Paginated (20 per page, max 50) because
//   the log grows forever and an unpaged read would cross DB limits.
//   kind filters by the action prefix (area, user, module, donation,
//   listing, phone, mcp_key, audit, other). range limits to the last
//   N days (7 / 30 / 90 / all).
// DELETE /api/admin/audit?olderThanDays=7|15|30|60
//   Super Admin only. Deletes entries older than N days, then writes
//   one audit.clean entry so the cleanup itself stays on record.

import { currentRole, currentUser } from "@/auth";
import db from "@/lib/db";
import { requireTotpWindow } from "@/lib/totp";

const PER_PAGE = 20;

const KNOWN_KINDS = [
  "area",
  "user",
  "module",
  "donation",
  "listing",
  "proposal",
  "phone",
  "mcp_key",
  "audit",
];

const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  const role = await currentRole();
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const kind = (searchParams.get("kind") ?? "all").trim();
  const range = (searchParams.get("range") ?? "all").trim();
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const perPage = Math.min(
    50,
    Math.max(1, Number(searchParams.get("perPage") ?? String(PER_PAGE)) || PER_PAGE),
  );

  const where = {
    ...(range !== "all"
      ? { createdAt: { gte: new Date(Date.now() - (Number(range) || 7) * DAY_MS) } }
      : {}),
    ...(kind === "other"
      ? {
          NOT: {
            OR: KNOWN_KINDS.map((k) => ({ action: { startsWith: `${k}.` } })),
          },
        }
      : kind !== "all"
        ? { action: { startsWith: `${kind}.` } }
        : {}),
  };

  const [total, rows] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        actor: { select: { firstName: true, name: true, email: true } },
      },
    }),
  ]);

  const logs = rows.map(
    (r: {
      id: string;
      action: string;
      entityType: string;
      entityId: string | null;
      details: unknown;
      createdAt: Date;
      actor: { firstName: string | null; name: string | null; email: string | null } | null;
    }) => ({
      id: r.id,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      details: r.details,
      createdAt: r.createdAt.toISOString(),
      actorName:
        r.actor?.firstName || r.actor?.name || r.actor?.email || null,
    }),
  );

  return Response.json({
    logs,
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}

export async function DELETE(request: Request) {
  const role = await currentRole();
  if (role !== "SUPER_ADMIN") {
    return Response.json({ error: "Super Admin only" }, { status: 403 });
  }
  const user = await currentUser();
  const totp = await requireTotpWindow(user?.id ?? "");
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const { searchParams } = new URL(request.url);
  const olderThanDays = Number(searchParams.get("olderThanDays") ?? "");
  if (![7, 15, 30, 60].includes(olderThanDays)) {
    return Response.json(
      { error: "olderThanDays must be 7, 15, 30 or 60" },
      { status: 400 },
    );
  }
  const cutoff = new Date(Date.now() - olderThanDays * DAY_MS);
  const result = await db.auditLog.deleteMany({
    where: { createdAt: { lt: cutoff } },
  });
  await db.auditLog.create({
    data: {
      actorId: user?.id ?? null,
      action: "audit.clean",
      entityType: "AuditLog",
      entityId: null,
      details: { olderThanDays, deleted: result.count },
    },
  });
  return Response.json({ deleted: result.count });
}
