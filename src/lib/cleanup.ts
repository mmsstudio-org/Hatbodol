// HatBodol — garbage cleanup: stale push tokens and old sold
// listing images, plus the shared listing-delete helper.
//
// Rules:
// - PushToken rows not seen for the configured days (default 90)
//   are unsubscribed from all_users, then deleted. Batch limited.
// - SOLD / ASSUMED_SOLD listings past the configured days
//   (default 30) have their uploaded images deleted from the
//   storage provider they came from, and the image rows removed,
//   so the page falls back to the generated title cover. The
//   listing record and history stay. Drive images have no file to
//   delete, only the row goes. A storage failure keeps that image
//   row, so the next run retries it; already-cleaned listings have
//   no image rows and are skipped, so runs are idempotent.
// - Listing hard delete removes the listing and every uploaded
//   image file. Failures are counted and audit-logged, never
//   silently swallowed; the StoredFile row stays on failure so
//   the orphan can still be found and deleted later.
//
// Retention is configurable in Site Settings (TECHNICAL):
// cleanup_push_token_stale_days and cleanup_sold_image_days.

import db from "@/lib/db";
import { deleteObject, deleteObjectByUrl } from "@/lib/storage";
import { unsubscribeTokensFromTopic } from "@/lib/push";
import { getSetting } from "@/lib/site-settings";
import {
  DEFAULT_PUSH_TOKEN_STALE_DAYS,
  DEFAULT_SOLD_IMAGE_DAYS,
  clampRetentionDays,
  soldImageDue,
  staleCutoff,
} from "@/lib/cleanup-shared";

export const CLEANUP_TOKEN_BATCH = 200;
export const CLEANUP_LISTING_BATCH = 50;

export async function getCleanupRetention() {
  const [tokenDays, soldDays] = await Promise.all([
    getSetting<unknown>(
      "TECHNICAL",
      "cleanup_push_token_stale_days",
      DEFAULT_PUSH_TOKEN_STALE_DAYS,
    ),
    getSetting<unknown>(
      "TECHNICAL",
      "cleanup_sold_image_days",
      DEFAULT_SOLD_IMAGE_DAYS,
    ),
  ]);
  return {
    pushTokenStaleDays: clampRetentionDays(
      tokenDays,
      DEFAULT_PUSH_TOKEN_STALE_DAYS,
      7,
      365,
    ),
    soldImageDays: clampRetentionDays(
      soldDays,
      DEFAULT_SOLD_IMAGE_DAYS,
      1,
      365,
    ),
  };
}

interface ListingImageRow {
  id: string;
  url: string;
  source: string;
  storageKey: string | null;
  storageProviderId: string | null;
}

/** Delete one image file from its original provider. Drive images
 *  have no file. Throws when the storage delete itself fails. */
async function deleteImageFile(img: ListingImageRow): Promise<void> {
  if (img.source === "DRIVE") return;
  if (img.storageKey) {
    await deleteObject(img.storageKey, img.storageProviderId);
  } else {
    await deleteObjectByUrl(img.url, img.storageProviderId);
  }
}

/**
 * Hard-delete a listing and its uploaded image files. This is the
 * one shared path for every listing delete (admin listings page
 * and the floating admin bar both call the same API, which calls
 * this). The listing row goes first so it can never point at
 * deleted files; image file failures are returned and audit-logged
 * with the listing id, and their StoredFile rows remain for later
 * manual cleanup.
 */
export async function deleteListingWithImages(
  listingId: string,
  actorId: string | null,
  reason?: string | null,
  auditDetails?: Record<string, unknown>,
) {
  const images = (await db.listingImage.findMany({
    where: { listingId },
    select: {
      id: true,
      url: true,
      source: true,
      storageKey: true,
      storageProviderId: true,
    },
  })) as ListingImageRow[];
  await db.listing.delete({ where: { id: listingId } });
  let deletedFiles = 0;
  const failures: string[] = [];
  for (const img of images) {
    try {
      await deleteImageFile(img);
      if (img.source !== "DRIVE") deletedFiles += 1;
    } catch (e) {
      failures.push(img.storageKey ?? img.url);
      console.error("Listing image delete failed", listingId, e);
    }
  }
  await db.auditLog.create({
    data: {
      actorId,
      action: "listing.delete",
      entityType: "Listing",
      entityId: listingId,
      details: {
        reason: reason || null,
        ...(auditDetails ?? {}),
        imageCount: images.length,
        deletedFiles,
        failedFiles: failures,
      },
    },
  });
  return { imageCount: images.length, deletedFiles, failures };
}

export interface CleanupResult {
  pushTokenStaleDays: number;
  soldImageDays: number;
  staleTokensDeleted: number;
  soldListingsCleaned: number;
  soldImagesDeleted: number;
  soldImageFailures: number;
  listingIds: string[];
}

/**
 * One cleanup run: stale push tokens, then old sold listing
 * images. Batch limited and idempotent. Audit-logged as
 * cleanup.run with counts and the cleaned listing ids.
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

  const result: CleanupResult = {
    pushTokenStaleDays: retention.pushTokenStaleDays,
    soldImageDays: retention.soldImageDays,
    staleTokensDeleted: stale.length,
    soldListingsCleaned,
    soldImagesDeleted,
    soldImageFailures,
    listingIds,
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
