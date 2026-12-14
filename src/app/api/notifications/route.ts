// HatBodol — notifications.
// GET /api/notifications?page= — signed in, newest first.
// PATCH /api/notifications { id } — mark one read; { all: true } —
// mark all read.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/lib/notifications";
import { toNotification } from "@/lib/shop";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return err("Unauthorized", 401);
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const result = await listNotifications(session.user.id, page, 20);
  return Response.json({
    items: (result.items as never[]).map((n) => toNotification(n as never)),
    total: result.total,
    unread: result.unread,
    page: result.page,
    perPage: result.perPage,
    totalPages: result.totalPages,
  });
}

export async function PATCH(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) return err("Unauthorized", 401);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  try {
    if (body.all === true) {
      await markAllNotificationsRead(session.user.id);
      return Response.json({ ok: true });
    }
    if (typeof body.id === "string") {
      await markNotificationRead(body.id, session.user.id);
      return Response.json({ ok: true });
    }
    return err("id or all is required", 400);
  } catch (e) {
    return err((e as Error).message || "Could not update", 400);
  }
}
