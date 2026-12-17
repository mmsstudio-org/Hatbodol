// HatBadal — push token registration (signed-in only).
// POST /api/push/tokens { token, platform? } registers this
// browser/device for the signed-in user. The same token under a
// different user is reassigned. DELETE with { token } removes
// this browser's token (logout, toggle off) and unsubscribes it
// from the all_users topic.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import { registerPushToken, removePushToken } from "@/lib/push";
import { validatePushToken } from "@/lib/push-shared";

async function readToken(request: Request) {
  let body: { token?: unknown; platform?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return { token: null, platform: null };
  }
  return {
    token: validatePushToken(body.token),
    platform:
      typeof body.platform === "string"
        ? body.platform.trim().slice(0, 60) || null
        : null,
  };
}

export async function POST(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { token, platform } = await readToken(request);
  if (!token) {
    return Response.json({ error: "A valid token is required" }, { status: 400 });
  }
  const result = await registerPushToken(session.user.id, token, {
    userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
    platform,
  });
  return Response.json({ ok: true, ...result });
}

export async function DELETE(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { token } = await readToken(request);
  if (!token) {
    return Response.json({ error: "A valid token is required" }, { status: 400 });
  }
  const result = await removePushToken(token, session.user.id);
  return Response.json({ ok: true, ...result });
}
