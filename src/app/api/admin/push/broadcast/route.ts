// HatBadal — admin broadcast to the all_users topic.
// POST /api/admin/push/broadcast { title, body, link? }
// Permission: admin.notifications or site_settings.technical, plus the 15-minute TOTP
// sensitive window like a settings save. Audit-logged.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { pushConfiguredStatus, sendBroadcast } from "@/lib/push";
import { validateBroadcast } from "@/lib/push-shared";

export async function POST(request: Request) {
  const gate = await adminSession({
    permission: ["admin.notifications", "site_settings.technical"],
  });
  if (!gate.ok) return gate.response;
  let body: { title?: unknown; body?: unknown; link?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const validated = validateBroadcast(body);
  if ("error" in validated) {
    return Response.json({ error: validated.error }, { status: 400 });
  }
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  const status = pushConfiguredStatus();
  if (!status.serverConfigured) {
    return Response.json(
      {
        error:
          "Firebase server push is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY, then restart.",
        configured: false,
      },
      { status: 503 },
    );
  }
  try {
    const result = await sendBroadcast(validated.value);
    await db.auditLog.create({
      data: {
        actorId: gate.session.user.id,
        action: "push.broadcast",
        entityType: "PushTopic",
        entityId: status.topic,
        details: {
          title: validated.value.title,
          link: validated.value.link,
          messageId: result.messageId ?? null,
        },
      },
    });
    return Response.json({
      ok: true,
      messageId: result.messageId ?? null,
      deviceCount: result.deviceCount,
    });
  } catch (e) {
    console.error("Broadcast failed", e);
    return Response.json(
      {
        error: "Broadcast could not be sent. Check the Firebase configuration.",
        code: (e as { code?: string })?.code ?? "broadcast_failed",
      },
      { status: 502 },
    );
  }
}
