// HatBadal — orphan upload cleanup with reference double-check.

import db from "@/lib/db";
import { deleteObject } from "@/lib/storage";
import {
  contentReferencesFile,
  orphanCutoff,
} from "@/lib/stored-file-shared";
import { CLEANUP_ORPHAN_BATCH } from "./retention";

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
export async function cleanupOrphanUploads(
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
