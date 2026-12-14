// HatBodol — master push toggle (signed-in only).
// PATCH /api/push/preferences { enabled } — turning push off
// removes every device token and unsubscribes them from the
// all_users topic, and stops the permission prompt. Turning it on
// only flips the toggle; the browser registers from Settings.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import db from "@/lib/db";
import { removeAllPushTokens } from "@/lib/push";

export async function PATCH(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { enabled?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body.enabled !== "boolean") {
    return Response.json({ error: "enabled must be true or false" }, { status: 400 });
  }
  await db.user.update({
    where: { id: session.user.id },
    data: { pushNotificationsEnabled: body.enabled },
  });
  const removed = body.enabled
    ? 0
    : (await removeAllPushTokens(session.user.id)).removed;
  return Response.json({ ok: true, enabled: body.enabled, removed });
}
