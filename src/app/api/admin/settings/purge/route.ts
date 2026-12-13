// HatBodol — purge the site-settings cache.
// POST /api/admin/settings/purge — Super Admin only. Clears the
// in-memory settings cache (7-day TTL) so the next read hits the
// database. Audit-logged.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { purgeSettingsCache } from "@/lib/site-settings";
import { revalidateAllPublic } from "@/lib/revalidate-public";

export async function POST() {
  const gate = await adminSession({
    permission: ["site_settings.basic", "site_settings.technical"],
  });
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  purgeSettingsCache();
  // Purge Cache covers the whole public site: settings copy,
  // home data, listings, gallery, blog and new books.
  revalidateAllPublic();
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
