// HatBadal — admin module flags.
// GET /api/admin/modules — Admin / Super Admin. Lists ModuleFlag
//   rows from the database with their area scope.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { ensureTutorModuleFlag } from "@/lib/tutors";
import { sortByModuleOrder } from "@/lib/modules";

export async function GET() {
  const gate = await adminSession({ permission: "admin.modules" });
  if (!gate.ok) return gate.response;
  await ensureTutorModuleFlag();
  const rows = await db.moduleFlag.findMany({
    orderBy: { key: "asc" },
    include: { _count: { select: { areas: true } } },
  });
  return Response.json({
    modules: sortByModuleOrder(
      rows as {
        key: string;
        labelBn: string;
        labelEn: string;
        isEnabled: boolean;
        isLocked: boolean;
        scope: string;
        enableWhenActiveUsers: number | null;
        _count: { areas: number };
      }[],
    ).map((r) => ({
      key: r.key,
      labelBn: r.labelBn,
      labelEn: r.labelEn,
      isEnabled: r.isEnabled,
      isLocked: r.isLocked,
      scope: r.scope,
      enableWhenActiveUsers: r.enableWhenActiveUsers,
      areaCount: r._count.areas,
    })),
  });
}
