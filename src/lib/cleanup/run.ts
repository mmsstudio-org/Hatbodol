// HatBodol — one full cleanup run (tokens, sold images, orphans).

import db from "@/lib/db";
import { unsubscribeTokensFromTopic } from "@/lib/push";
import { soldImageDue, staleCutoff } from "@/lib/cleanup-shared";
import {
  CLEANUP_LISTING_BATCH,
  CLEANUP_NOTIFICATION_BATCH,
  CLEANUP_REPORT_BATCH,
  CLEANUP_SESSION_BATCH,
  CLEANUP_TOKEN_BATCH,
  getCleanupRetention,
} from "./retention";
import { deleteImageFile, type ListingImageRow } from "./listing-delete";
import { cleanupOrphanUploads } from "./orphans";
import {
  getAccountDeletionGraceDays,
  purgeDueAccounts,
} from "@/lib/account-deletion";

export interface CleanupResult {
  pushTokenStaleDays: number;
  soldImageDays: number;
  orphanUploadHours: number;
  notificationReadDays: number;
  readNotificationsDeleted: number;
  staleTokensDeleted: number;
  soldListingsCleaned: number;
  soldImagesDeleted: number;
  soldImageFailures: number;
  orphanUploadsDeleted: number;
  orphanUploadsRescued: number;
  orphanUploadFailures: number;
  listingIds: string[];
  orphanDeletedIds: string[];
  orphanRescuedIds: string[];
  accountDeletionGraceDays: number;
  accountsPurged: number;
  expiredSessionsDeleted: number;
  reportResolvedDays: number;
  resolvedReportsDeleted: number;
}

/**
 * One cleanup run: stale push tokens, old sold listing images,
 * then orphan uploads. Batch limited and idempotent.
 * Audit-logged as cleanup.run with counts and the cleaned ids.
 */
export async function runCleanup(
  actorId: string | null,
  now: Date = new Date(),
): Promise<CleanupResult> {
  const retention = await getCleanupRetention();

  // Stale push tokens: unsubscribe first, then delete rows.
  const stale = (await db.pushToken.findMany({
    where: {
      lastSeenAt: { lt: staleCutoff(now, retention.pushTokenStaleDays) },
    },
    select: { id: true, token: true },
    orderBy: { lastSeenAt: "asc" },
    take: CLEANUP_TOKEN_BATCH,
  })) as { id: string; token: string }[];
  if (stale.length > 0) {
    await unsubscribeTokensFromTopic(stale.map((t) => t.token));
    await db.pushToken.deleteMany({
      where: { id: { in: stale.map((t) => t.id) } },
    });
  }

  // Old sold listings that still have image rows.
  const cutoff = staleCutoff(now, retention.soldImageDays);
  const candidates = (await db.listing.findMany({
    where: {
      OR: [
        { status: "SOLD", soldAt: { lt: cutoff } },
        { status: "ASSUMED_SOLD", assumedSoldAt: { lt: cutoff } },
        {
          status: "ASSUMED_SOLD",
          assumedSoldAt: null,
          updatedAt: { lt: cutoff },
        },
      ],
      images: { some: {} },
    },
    select: {
      id: true,
      status: true,
      soldAt: true,
      assumedSoldAt: true,
      updatedAt: true,
      images: {
        select: {
          id: true,
          url: true,
          source: true,
          storageKey: true,
          storageProviderId: true,
        },
      },
    },
    orderBy: { updatedAt: "asc" },
    take: CLEANUP_LISTING_BATCH,
  })) as Array<{
    id: string;
    status: string;
    soldAt: Date | null;
    assumedSoldAt: Date | null;
    updatedAt: Date;
    images: ListingImageRow[];
  }>;

  let soldListingsCleaned = 0;
  let soldImagesDeleted = 0;
  let soldImageFailures = 0;
  const listingIds: string[] = [];
  for (const listing of candidates) {
    if (!soldImageDue(listing, now, retention.soldImageDays)) continue;
    let cleanedHere = 0;
    for (const img of listing.images) {
      try {
        await deleteImageFile(img);
        await db.listingImage.delete({ where: { id: img.id } });
        cleanedHere += 1;
      } catch (e) {
        // Keep the image row: the next run retries this file.
        soldImageFailures += 1;
        console.error("Sold image cleanup failed", listing.id, e);
      }
    }
    if (cleanedHere > 0) {
      soldListingsCleaned += 1;
      soldImagesDeleted += cleanedHere;
      listingIds.push(listing.id);
    }
  }

  // Personal notifications past retention, READ OR UNREAD: both
  // are deleted after the retention days (user decision; this
  // supersedes the earlier unread-never-delete rule). System
  // notices are a separate model and are never auto-deleted by
  // cleanup; their expiry only hides them from users and they
  // stay in history. Batch limited per run. The result/audit
  // field names keep their existing shape.
  let readNotificationsDeleted = 0;
  if (retention.notificationReadDays > 0) {
    const staleNotifications = (await db.notification.findMany({
      where: {
        createdAt: {
          lt: staleCutoff(now, retention.notificationReadDays),
        },
      },
      select: { id: true },
      orderBy: { createdAt: "asc" },
      take: CLEANUP_NOTIFICATION_BATCH,
    })) as { id: string }[];
    if (staleNotifications.length > 0) {
      const deleted = await db.notification.deleteMany({
        where: { id: { in: staleNotifications.map((n) => n.id) } },
      });
      readNotificationsDeleted = deleted.count;
    }
  }

  // Soft-deleted accounts past the admin grace period: full purge.
  const accountDeletionGraceDays = await getAccountDeletionGraceDays();
  const accountsPurged =
    accountDeletionGraceDays > 0
      ? await purgeDueAccounts(now, accountDeletionGraceDays)
      : 0;

  // Expired login sessions: rows past expiry are dead weight.
  const expiredSessions = (await db.session.findMany({
    where: { expires: { lt: now } },
    select: { id: true },
    orderBy: { expires: "asc" },
    take: CLEANUP_SESSION_BATCH,
  })) as { id: string }[];
  let expiredSessionsDeleted = 0;
  if (expiredSessions.length > 0) {
    const deleted = await db.session.deleteMany({
      where: { id: { in: expiredSessions.map((x) => x.id) } },
    });
    expiredSessionsDeleted = deleted.count;
  }

  // Resolved/dismissed reports past retention. Open and
  // escalated reports are never auto-deleted.
  let resolvedReportsDeleted = 0;
  if (retention.reportResolvedDays > 0) {
    const staleReports = (await db.report.findMany({
      where: {
        status: { in: ["ACTION_TAKEN", "DISMISSED"] },
        resolvedAt: {
          lt: staleCutoff(now, retention.reportResolvedDays),
        },
      },
      select: { id: true },
      orderBy: { resolvedAt: "asc" },
      take: CLEANUP_REPORT_BATCH,
    })) as { id: string }[];
    if (staleReports.length > 0) {
      const deleted = await db.report.deleteMany({
        where: { id: { in: staleReports.map((r) => r.id) } },
      });
      resolvedReportsDeleted = deleted.count;
    }
  }

  const orphans = await cleanupOrphanUploads(
    now,
    retention.orphanUploadHours,
  );

  const result: CleanupResult = {
    pushTokenStaleDays: retention.pushTokenStaleDays,
    soldImageDays: retention.soldImageDays,
    orphanUploadHours: retention.orphanUploadHours,
    notificationReadDays: retention.notificationReadDays,
    readNotificationsDeleted,
    staleTokensDeleted: stale.length,
    soldListingsCleaned,
    soldImagesDeleted,
    soldImageFailures,
    orphanUploadsDeleted: orphans.deleted,
    orphanUploadsRescued: orphans.rescued,
    orphanUploadFailures: orphans.failures,
    listingIds,
    orphanDeletedIds: orphans.deletedIds,
    orphanRescuedIds: orphans.rescuedIds,
    accountDeletionGraceDays,
    accountsPurged,
    expiredSessionsDeleted,
    reportResolvedDays: retention.reportResolvedDays,
    resolvedReportsDeleted,
  };
  await db.auditLog.create({
    data: {
      actorId,
      action: "cleanup.run",
      entityType: "Cleanup",
      entityId: null,
      details: { ...result },
    },
  });
  return result;
}
