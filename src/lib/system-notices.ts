// HatBadal — system notices, server side. Audience matching,
// per-user read tracking and the panel push. A notice is stored
// once and shown to every matching user; reads are one row per
// user who opened it, which is also the admin read count.

import db from "@/lib/db";
import { sendPushToUser } from "@/lib/push/send";
import {
  noticeExpiresAt,
  type NoticeAudience,
  type NoticeInput,
} from "@/lib/system-notices-shared";

export interface SystemNoticeDto {
  id: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  link: string | null;
  audience: NoticeAudience;
  pinned: boolean;
  expiresAt: string | null;
  expired: boolean;
  isRead: boolean;
  readCount: number;
  pushSentAt: string | null;
  pushDeviceCount: number | null;
  pushError: string | null;
  createdAt: string;
  updatedAt: string;
}

type NoticeRow = {
  id: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  link: string | null;
  audience: NoticeAudience;
  pinned: boolean;
  expiresAt: Date | null;
  pushSentAt: Date | null;
  pushDeviceCount: number | null;
  pushError: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count?: { reads: number };
  reads?: { id: string }[];
};

export function toNoticeDto(row: NoticeRow, now = new Date()): SystemNoticeDto {
  return {
    id: row.id,
    titleBn: row.titleBn,
    titleEn: row.titleEn,
    bodyBn: row.bodyBn,
    bodyEn: row.bodyEn,
    link: row.link,
    audience: row.audience,
    pinned: row.pinned,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    expired: row.expiresAt !== null && row.expiresAt <= now,
    isRead: (row.reads?.length ?? 0) > 0,
    readCount: row._count?.reads ?? 0,
    pushSentAt: row.pushSentAt?.toISOString() ?? null,
    pushDeviceCount: row.pushDeviceCount,
    pushError: row.pushError,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Audiences a user belongs to: everyone is ALL; TUTORS have a
 *  tutor profile, SELLERS have posted at least one listing,
 *  ADMINS hold the ADMIN or SUPER_ADMIN primary role. */
export async function audiencesForUser(
  userId: string,
): Promise<NoticeAudience[]> {
  const user = (await db.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      tutorProfile: { select: { id: true } },
      listings: { select: { id: true }, take: 1 },
    },
  })) as {
    role: string;
    tutorProfile: { id: string } | null;
    listings: { id: string }[];
  } | null;
  const audiences: NoticeAudience[] = ["ALL"];
  if (!user) return audiences;
  if (user.tutorProfile) audiences.push("TUTORS");
  if (user.listings.length > 0) audiences.push("SELLERS");
  if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
    audiences.push("ADMINS");
  }
  return audiences;
}

function visibleWhere(audiences: NoticeAudience[], now: Date) {
  return {
    audience: { in: audiences },
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  };
}

/** Notices a user can see, pinned first, then newest. Expired
 *  notices never show. Paginated like personal notifications. */
export async function listNoticesForUser(
  userId: string,
  page = 1,
  perPage = 20,
) {
  const now = new Date();
  const audiences = await audiencesForUser(userId);
  const where = visibleWhere(audiences, now);
  const [items, total, unread] = await Promise.all([
    db.systemNotice.findMany({
      where,
      include: {
        _count: { select: { reads: true } },
        reads: { where: { userId }, select: { id: true } },
      },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.systemNotice.count({ where }),
    db.systemNotice.count({
      where: { ...where, reads: { none: { userId } } },
    }),
  ]);
  return {
    items: (items as NoticeRow[]).map((row) => toNoticeDto(row, now)),
    total,
    unread,
    page,
    perPage,
    totalPages: Math.ceil(total / perPage),
  };
}

export async function unreadNoticeCount(userId: string): Promise<number> {
  const audiences = await audiencesForUser(userId);
  return db.systemNotice.count({
    where: {
      ...visibleWhere(audiences, new Date()),
      reads: { none: { userId } },
    },
  });
}

/** Mark one notice read for a user. Only a notice the user can
 *  actually see counts; anything else is a quiet no-op. */
export async function markNoticeRead(noticeId: string, userId: string) {
  const audiences = await audiencesForUser(userId);
  const notice = await db.systemNotice.findFirst({
    where: { id: noticeId, ...visibleWhere(audiences, new Date()) },
    select: { id: true },
  });
  if (!notice) return false;
  await db.systemNoticeRead.upsert({
    where: { noticeId_userId: { noticeId, userId } },
    update: {},
    create: { noticeId, userId },
  });
  return true;
}

export async function markAllNoticesRead(userId: string) {
  const audiences = await audiencesForUser(userId);
  const notices = (await db.systemNotice.findMany({
    where: {
      ...visibleWhere(audiences, new Date()),
      reads: { none: { userId } },
    },
    select: { id: true },
  })) as { id: string }[];
  if (notices.length === 0) return 0;
  await db.systemNoticeRead.createMany({
    data: notices.map((notice) => ({ noticeId: notice.id, userId })),
    skipDuplicates: true,
  });
  return notices.length;
}

/** User ids in an audience, for the panel push. */
export async function audienceUserIds(
  audience: NoticeAudience,
): Promise<string[]> {
  const where =
    audience === "TUTORS"
      ? { tutorProfile: { isNot: null } }
      : audience === "SELLERS"
        ? { listings: { some: {} } }
        : audience === "ADMINS"
          ? { role: { in: ["ADMIN", "SUPER_ADMIN"] as never[] } }
          : {};
  const rows = (await db.user.findMany({
    where: { ...where, suspended: false },
    select: { id: true },
  })) as { id: string }[];
  return rows.map((row) => row.id);
}

/**
 * Push a published notice to its audience, per user so each
 * device gets the notice in that user's language and the master
 * push switch is respected. Returns how many devices accepted.
 * Never throws: an unconfigured Firebase records an error on the
 * notice instead of blocking the publish.
 */
export async function sendNoticePush(
  noticeId: string,
  input: NoticeInput,
): Promise<{ sent: number; error: string | null }> {
  const userIds = await audienceUserIds(input.audience);
  let sent = 0;
  let configured = true;
  const chunkSize = 20;
  for (let i = 0; i < userIds.length; i += chunkSize) {
    const results = await Promise.all(
      userIds.slice(i, i + chunkSize).map((userId) =>
        sendPushToUser(userId, {
          titleBn: input.titleBn,
          titleEn: input.titleEn,
          bodyBn: input.bodyBn,
          bodyEn: input.bodyEn,
          type: "SYSTEM_NOTICE",
          url: input.link ?? "/notifications?tab=system",
          notificationId: noticeId,
        }).catch(() => null),
      ),
    );
    for (const result of results) {
      if (!result) continue;
      sent += result.sent;
      if (!result.configured) configured = false;
    }
  }
  const error = configured
    ? null
    : "Firebase push is not configured; the notice was published without push.";
  await db.systemNotice.update({
    where: { id: noticeId },
    data: {
      pushSentAt: new Date(),
      pushDeviceCount: sent,
      pushError: error,
    },
  });
  return { sent, error };
}

/** Create a notice, then push it when the toggle was on. */
export async function createNotice(input: NoticeInput, actorId: string) {
  const notice = await db.systemNotice.create({
    data: {
      titleBn: input.titleBn,
      titleEn: input.titleEn,
      bodyBn: input.bodyBn,
      bodyEn: input.bodyEn,
      link: input.link,
      audience: input.audience,
      pinned: input.pinned,
      expiresAt: noticeExpiresAt(input.expiryDays),
      createdById: actorId,
    },
    include: { _count: { select: { reads: true } } },
  });
  let push: { sent: number; error: string | null } | null = null;
  if (input.sendPush) {
    push = await sendNoticePush((notice as { id: string }).id, input);
  }
  const fresh = await db.systemNotice.findUnique({
    where: { id: (notice as { id: string }).id },
    include: { _count: { select: { reads: true } } },
  });
  return { notice: toNoticeDto(fresh as NoticeRow), push };
}
