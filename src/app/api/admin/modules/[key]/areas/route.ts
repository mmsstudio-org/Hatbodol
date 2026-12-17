// HatBadal — per-module area scope picker (Phase 3 deferred).
// GET /api/admin/modules/[key]/areas — Admin / Super Admin. Lists
//   every effectively-enabled AREA node plus the ids this module
//   has selected (ModuleArea rows).
// POST { areaIds: string[] } — replaces the module's selected areas
//   (only AREA-level nodes, and only ones that exist). The module's
//   scope value itself is set via PATCH /api/admin/modules/[key].

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { listAddressNodes } from "@/lib/addresses";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const gate = await adminSession({ permission: "admin.modules" });
  if (!gate.ok) return gate.response;
  const { key } = await params;
  const flag = await db.moduleFlag.findUnique({ where: { key } });
  if (!flag) return err("Module not found", 404);
  const [nodes, selected] = await Promise.all([
    listAddressNodes(),
    db.moduleArea.findMany({
      where: { moduleId: (flag as { id: string }).id },
      select: { areaId: true },
    }),
  ]);
  const areas = nodes
    .filter((n) => n.level === "AREA")
    .map((n) => ({ id: n.id, slug: n.slug, nameBn: n.nameBn, nameEn: n.nameEn }));
  return Response.json({
    key,
    scope: (flag as { scope: string }).scope,
    areas,
    selectedAreaIds: (selected as { areaId: string }[]).map((s) => s.areaId),
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const gate = await adminSession({ permission: "admin.modules" });
  if (!gate.ok) return gate.response;
  const { key } = await params;
  const flag = await db.moduleFlag.findUnique({ where: { key } });
  if (!flag) return err("Module not found", 404);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  if (!Array.isArray(body.areaIds)) {
    return err("areaIds must be an array", 400);
  }
  const nodes = await listAddressNodes();
  const areaIds = new Set(
    nodes.filter((n) => n.level === "AREA").map((n) => n.id),
  );
  const wanted = [...new Set(body.areaIds.filter((v): v is string => typeof v === "string"))].filter(
    (id) => areaIds.has(id),
  );
  const moduleId = (flag as { id: string }).id;
  await db.$transaction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (tx: any) => {
      await tx.moduleArea.deleteMany({ where: { moduleId } });
      if (wanted.length > 0) {
        await tx.moduleArea.createMany({
          data: wanted.map((areaId) => ({ moduleId, areaId })),
        });
      }
    },
  );
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "module.areas",
      entityType: "ModuleFlag",
      entityId: key,
      details: { areaCount: wanted.length },
    },
  });
  return Response.json({ ok: true, key, selectedAreaIds: wanted });
}
