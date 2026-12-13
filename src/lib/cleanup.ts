// HatBodol — garbage cleanup: stale push tokens, old sold
// listing images and orphan uploads, plus the shared
// listing-delete helper.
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
// - Orphan uploads: StoredFile rows still PENDING past the
//   configured hours (default 24, 0 = off) are deleted from the
//   provider they were uploaded to. SAFETY: before deleting, each
//   file is double-checked against every place that can reference
//   it (listing images, blog cover + content, gallery photo +
//   descriptions, site setting values). A referenced file is
//   marked ATTACHED instead of deleted. Rows from before orphan
//   tracking default to ATTACHED in the schema, so old files are
//   never mass-deleted. Drive-link images have no StoredFile row
//   and are untouched.
// Retention is configurable in Site Settings (TECHNICAL):
// cleanup_push_token_stale_days, cleanup_sold_image_days and
// cleanup_orphan_upload_hours.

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
import {
  clampOrphanUploadHours,
  contentReferencesFile,
  orphanCutoff,
} from "@/lib/stored-file-shared";

export const CLEANUP_TOKEN_BATCH = 200;
export const CLEANUP_LISTING_BATCH = 50;
export const CLEANUP_ORPHAN_BATCH = 100;

export async function getCleanupRetention() {
  const [tokenDays, soldDays, orphanHours] = await Promise.all([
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
    getSetting<unknown>("TECHNICAL", "cleanup_orphan_upload_hours", 24),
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
    orphanUploadHours: clampOrphanUploadHours(orphanHours),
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


interface OrphanCandidate {
  id: string;
  key: string;
  url: string;
  providerId: string;
  kind: string;
  uploadedById: string | null;
  createdAt: Date;
}

interface FileReference {
  attachedType: string;
  attachedId: string;
}

/**
 * Safety double-check for orphan candidates: find every candidate
 * still referenced somewhere, so it can be marked ATTACHED
 * instead of deleted. Checks listing images, blog cover and
 * content JSON, gallery photo and descriptions, and every site
 * setting value (logo, favicon and any image URL in copy).
 * Content scans page through rows in chunks and stop once every
 * candidate is accounted for.
 */
async function findOrphanReferences(
  candidates: OrphanCandidate[],
): Promise<Map<string, FileReference>> {
  const refs = new Map<string, FileReference>();
  const keys = candidates.map((c) => c.key);
  const urls = candidates.map((c) => c.url);
  const byKeyOrUrl = (
    rows: { key: string | null; url: string | null; id: string }[],
    attachedType: string,
  ) => {
    for (const row of rows) {
      for (const c of candidates) {
        if (refs.has(c.id)) continue;
        if ((row.key && row.key === c.key) || (row.url && row.url === c.url)) {
          refs.set(c.id, { attachedType, attachedId: row.id });
        }
      }
    }
  };

  const listingImages = (await db.listingImage.findMany({
    where: { OR: [{ storageKey: { in: keys } }, { url: { in: urls } }] },
    select: { listingId: true, url: true, storageKey: true },
  })) as { listingId: string; url: string; storageKey: string | null }[];
  byKeyOrUrl(
    listingImages.map((r) => ({
      key: r.storageKey,
      url: r.url,
      id: r.listingId,
    })),
    "Listing",
  );

  const blogCovers = (await db.blogPost.findMany({
    where: {
      OR: [{ coverStorageKey: { in: keys } }, { coverImageUrl: { in: urls } }],
    },
    select: { id: true, coverImageUrl: true, coverStorageKey: true },
  })) as {
    id: string;
    coverImageUrl: string | null;
    coverStorageKey: string | null;
  }[];
  byKeyOrUrl(
    blogCovers.map((r) => ({
      key: r.coverStorageKey,
      url: r.coverImageUrl,
      id: r.id,
    })),
    "BlogPost",
  );

  const galleryPhotos = (await db.galleryItem.findMany({
    where: {
      OR: [{ photoStorageKey: { in: keys } }, { photoUrl: { in: urls } }],
    },
    select: { id: true, photoUrl: true, photoStorageKey: true },
  })) as {
    id: string;
    photoUrl: string | null;
    photoStorageKey: string | null;
  }[];
  byKeyOrUrl(
    galleryPhotos.map((r) => ({
      key: r.photoStorageKey,
      url: r.photoUrl,
      id: r.id,
    })),
    "GalleryItem",
  );

  const remaining = () => candidates.filter((c) => !refs.has(c.id));

  // Blog inline images live inside the content JSON.
  const PAGE = 200;
  for (let skip = 0; remaining().length > 0; skip += PAGE) {
    const posts = (await db.blogPost.findMany({
      select: { id: true, content: true },
      orderBy: { id: "asc" },
      skip,
      take: PAGE,
    })) as { id: string; content: unknown }[];
    if (posts.length === 0) break;
    for (const post of posts) {
      for (const c of remaining()) {
        if (contentReferencesFile(post.content, c.url, c.key)) {
          refs.set(c.id, { attachedType: "BlogPost", attachedId: post.id });
        }
      }
    }
    if (posts.length < PAGE) break;
  }

  // Gallery descriptions are rich text too.
  for (let skip = 0; remaining().length > 0; skip += PAGE) {
    const items = (await db.galleryItem.findMany({
      select: { id: true, descriptionBn: true, descriptionEn: true },
      orderBy: { id: "asc" },
      skip,
      take: PAGE,
    })) as {
      id: string;
      descriptionBn: unknown;
      descriptionEn: unknown;
    }[];
    if (items.length === 0) break;
    for (const item of items) {
      for (const c of remaining()) {
        if (
          contentReferencesFile(item.descriptionBn, c.url, c.key) ||
          contentReferencesFile(item.descriptionEn, c.url, c.key)
        ) {
          refs.set(c.id, { attachedType: "GalleryItem", attachedId: item.id });
        }
      }
    }
    if (items.length < PAGE) break;
  }

  // Site settings: logo_url, favicon_url and any image URL saved
  // in copy or configuration values.
  if (remaining().length > 0) {
    const settings = (await db.siteSetting.findMany({
      select: { segment: true, key: true, value: true },
    })) as { segment: string; key: string; value: unknown }[];
    for (const setting of settings) {
      for (const c of remaining()) {
        if (contentReferencesFile(setting.value, c.url, c.key)) {
          refs.set(c.id, {
            attachedType: "SiteSetting",
            attachedId: `${setting.segment}:${setting.key}`,
          });
        }
      }
    }
  }

  return refs;
}

interface OrphanCleanupCounts {
  deleted: number;
  rescued: number;
  failures: number;
  deletedIds: string[];
  rescuedIds: string[];
}

/**
 * Delete pending uploads older than the configured hours from
 * their original provider. Referenced files are rescued (marked
 * ATTACHED). A provider in trash or unconfigured keeps the file
 * and the pending row, counted as a failure for the next run.
 */
async function cleanupOrphanUploads(
  now: Date,
  hours: number,
): Promise<OrphanCleanupCounts> {
  const counts: OrphanCleanupCounts = {
    deleted: 0,
    rescued: 0,
    failures: 0,
    deletedIds: [],
    rescuedIds: [],
  };
  const cutoff = orphanCutoff(now, hours);
  if (!cutoff) return counts; // 0 hours: orphan cleanup is off
  const candidates = (await db.storedFile.findMany({
    where: { status: "PENDING", createdAt: { lt: cutoff } },
    select: {
      id: true,
      key: true,
      url: true,
      providerId: true,
      kind: true,
      uploadedById: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
    take: CLEANUP_ORPHAN_BATCH,
  })) as OrphanCandidate[];
  if (candidates.length === 0) return counts;

  const refs = await findOrphanReferences(candidates);
  for (const candidate of candidates) {
    const ref = refs.get(candidate.id);
    if (ref) {
      const marked = await db.storedFile.updateMany({
        where: { id: candidate.id, status: "PENDING" },
        data: {
          status: "ATTACHED",
          attachedType: ref.attachedType,
          attachedId: ref.attachedId,
          attachedAt: now,
        },
      });
      if ((marked as { count: number }).count > 0) {
        counts.rescued += 1;
        counts.rescuedIds.push(candidate.id);
      }
      continue;
    }
    // Re-check right before deleting: a save may have attached
    // the file while the reference scan was running.
    const fresh = (await db.storedFile.findUnique({
      where: { id: candidate.id },
      select: { status: true },
    })) as { status: string } | null;
    if (!fresh) continue; // already gone
    if (fresh.status !== "PENDING") {
      counts.rescued += 1;
      counts.rescuedIds.push(candidate.id);
      continue;
    }
    try {
      const deleted = await deleteObject(candidate.key, candidate.providerId);
      if (deleted) {
        counts.deleted += 1;
        counts.deletedIds.push(candidate.id);
      } else {
        // Trashed, purged or unconfigured provider: keep the
        // pending row so a later run can retry.
        counts.failures += 1;
      }
    } catch (e) {
      counts.failures += 1;
      console.error("Orphan upload cleanup failed", candidate.id, e);
    }
  }
  return counts;
}

export interface CleanupResult {
  pushTokenStaleDays: number;
  soldImageDays: number;
  orphanUploadHours: number;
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

  const orphans = await cleanupOrphanUploads(
    now,
    retention.orphanUploadHours,
  );

  const result: CleanupResult = {
    pushTokenStaleDays: retention.pushTokenStaleDays,
    soldImageDays: retention.soldImageDays,
    orphanUploadHours: retention.orphanUploadHours,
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
