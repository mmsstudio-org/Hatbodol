// HatBadal — notifications.
// GET /api/notifications?tab=all|personal|system&page= — signed
//   in. Personal notifications newest first; system notices
//   pinned first. `unread` counts both, so the header bell
//   includes unread system notices.
// PATCH /api/notifications { id } — mark one personal read;
//   { noticeId } — mark one system notice read; { all: true } —
//   mark everything read.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/lib/notifications";
import {
  listNoticesForUser,
  markAllNoticesRead,
  markNoticeRead,
  unreadNoticeCount,
} from "@/lib/system-notices";
import { toNotification } from "@/lib/shop";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return err("Unauthorized", 401);
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const tabParam = sp.get("tab");
  const tab =
    tabParam === "personal" || tabParam === "system" ? tabParam : "all";
  const userId = session.user.id;

  const personal =
    tab === "system"
      ? null
      : await listNotifications(userId, page, 20);
  // All tab: notices ride on top of the first personal page,
  // pinned first; later pages are personal only.
  const notices =
    tab === "personal" || (tab === "all" && page > 1)
      ? null
      : await listNoticesForUser(userId, tab === "system" ? page : 1, 20);
  const noticeUnread = notices
    ? notices.unread
    : await unreadNoticeCount(userId);
  const personalUnread = personal
    ? personal.unread
    : (await listNotifications(userId, 1, 1)).unread;

  return Response.json({
    tab,
    items: personal
      ? (personal.items as never[]).map((n) => toNotification(n as never))
      : [],
    total: personal?.total ?? 0,
    unread: personalUnread + noticeUnread,
    personalUnread,
    notices: notices?.items ?? [],
    noticeTotal: notices?.total ?? 0,
    noticeUnread,
    page,
    perPage: 20,
    totalPages:
      tab === "system"
        ? (notices?.totalPages ?? 1)
        : (personal?.totalPages ?? 1),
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
      await markAllNoticesRead(session.user.id);
      return Response.json({ ok: true });
    }
    if (typeof body.noticeId === "string") {
      await markNoticeRead(body.noticeId, session.user.id);
      return Response.json({ ok: true });
    }
    if (typeof body.id === "string") {
      await markNotificationRead(body.id, session.user.id);
      return Response.json({ ok: true });
    }
    return err("id, noticeId or all is required", 400);
  } catch (e) {
    return err((e as Error).message || "Could not update", 400);
  }
}
