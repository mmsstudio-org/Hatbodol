// HatBodol — listing hard delete with its uploaded images.

import db from "@/lib/db";
import { deleteObject, deleteObjectByUrl } from "@/lib/storage";

export interface ListingImageRow {
  id: string;
  url: string;
  source: string;
  storageKey: string | null;
  storageProviderId: string | null;
}

/** Delete one image file from its original provider. Drive images
 *  have no file. Throws when the storage delete itself fails. */
export async function deleteImageFile(img: ListingImageRow): Promise<void> {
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
