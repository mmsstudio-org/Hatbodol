import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { getMarqueeConfig, saveMarqueeConfig } from "@/lib/marquee";
import { validateMarquee } from "@/lib/marquee-shared";
export async function GET() {
  const gate = await adminSession({ permission: "admin.notifications" });
  if (!gate.ok) return gate.response;
  return Response.json({ marquee: await getMarqueeConfig() });
}
export async function PATCH(request: Request) {
  const gate = await adminSession({ permission: "admin.notifications" });
  if (!gate.ok) return gate.response;
  let body: Record<string, unknown>;
  try { body = (await request.json()) as Record<string, unknown>; }
  catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const v = validateMarquee(body);
  if ("error" in v) return Response.json({ error: v.error }, { status: 400 });
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  await saveMarqueeConfig(v.value, gate.session.user.id);
  await db.auditLog.create({ data: { actorId: gate.session.user.id,
    action: "marquee.update", entityType: "SiteSetting", entityId: "marquee",
    details: { enabled: v.value.enabled } } });
  return Response.json({ ok: true, marquee: v.value });
}
