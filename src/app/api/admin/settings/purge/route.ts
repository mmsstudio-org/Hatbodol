// HatBodol — purge the site-settings cache.
// POST /api/admin/settings/purge — Super Admin only. Clears the
// in-memory settings cache (7-day TTL) so the next read hits the
// database. Audit-logged.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { purgeSettingsCache } from "@/lib/site-settings";

export async function POST() {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  purgeSettingsCache();
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "settings.purge",
      entityType: "SiteSetting",
      entityId: null,
      details: {},
    },
  });
  return Response.json({ ok: true });
}
