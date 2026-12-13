// HatBodol — run garbage cleanup now (admin trigger).
// POST /api/admin/cleanup/run
// Permission: site_settings.technical, plus the TOTP sensitive
// window. The run itself audit-logs counts as cleanup.run.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import { runCleanup } from "@/lib/cleanup";

export async function POST() {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  const result = await runCleanup(gate.session.user.id);
  return Response.json({ ok: true, ...result });
}
