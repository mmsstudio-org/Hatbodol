// HatBodol — admin push status.
// GET /api/admin/push/status — configured booleans and registered
// device count. Permission: admin.notifications or site_settings.technical. No secret
// values are ever returned.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { pushConfiguredStatus } from "@/lib/push";

export async function GET(request: Request) {
  const gate = await adminSession({
    permission: ["admin.notifications", "site_settings.technical"],
  });
  if (!gate.ok) return gate.response;
  void new URL(request.url).searchParams.get("t");
  const tokenCount = await db.pushToken.count();
  return Response.json({ ...pushConfiguredStatus(), tokenCount });
}
