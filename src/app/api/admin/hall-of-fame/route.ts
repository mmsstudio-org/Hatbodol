// HatBodol — admin Hall of Fame management.
// GET /api/admin/hall-of-fame?page= — every item (visible and
//   hidden) in manual order, paginated. Permission
//   admin.hall_of_fame (plain Admin included, dynamic roles can
//   grant it too).
// POST /api/admin/hall-of-fame — create; new items go to the end
//   of the manual order.

import { adminSession, pageParams } from "@/lib/admin-guard";
import db from "@/lib/db";
import {
  parseHallOfFameBody,
  toAdminHallOfFameItem,
  type HallOfFameRow,
} from "@/lib/hall-of-fame";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.hall_of_fame" });
  if (!gate.ok) return gate.response;
  const { page, perPage } = pageParams(request, 10);
  const [items, total] = await Promise.all([
    db.hallOfFameItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.hallOfFameItem.count(),
  ]);
  return Response.json({
    items: (items as HallOfFameRow[]).map(toAdminHallOfFameItem),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "admin.hall_of_fame" });
  if (!gate.ok) return gate.response;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const parsed = parseHallOfFameBody(body);
  if ("error" in parsed) return err(parsed.error, 400);

  const last = (await db.hallOfFameItem.findFirst({
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  })) as { sortOrder: number } | null;
  const created = (await db.hallOfFameItem.create({
    data: {
      ...parsed.data,
      descriptionBn: parsed.data.descriptionBn as never,
      descriptionEn: parsed.data.descriptionEn as never,
      sortOrder: (last?.sortOrder ?? -1) + 1,
    },
  })) as HallOfFameRow;
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "hall_of_fame.create",
      entityType: "HallOfFameItem",
      entityId: created.id,
      details: { type: created.type, titleBn: created.titleBn },
    },
  });
  return Response.json(
    { ok: true, item: toAdminHallOfFameItem(created) },
    { status: 201 },
  );
}
