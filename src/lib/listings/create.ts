// HatBadal — listing creation.
// Split out of src/lib/listings.ts; behaviour unchanged.

import { Prisma } from "@prisma/client";
import { AREA_CHAIN_SELECT } from "@/lib/location-display";
import db from "@/lib/db";
import { isTrustedSeller } from "@/lib/trust";
import { markStoredFilesAttached } from "@/lib/storage";

export interface CreateListingInput {
  sellerId: string;
  title: string;
  author?: string;
  categoryKey: string;
  edition?: string;
  condition: "NEW" | "GOOD" | "FAIR";
  price: number;
  originalPrice?: number;
  description: string;
  areaId: string;
  youtubeVideoId?: string;
  images: {
    url: string;
    source: "UPLOAD" | "DRIVE";
    storageKey?: string;
    providerId?: string;
    sizeBytes?: number;
    width?: number;
    height?: number;
  }[];
  /** Phase 4: Listing.module enum value, default "BOOKS". */
  module?: string;
  /** Mess seats only: "MALE" | "FEMALE", mandatory there. */
  gender?: "MALE" | "FEMALE";
  /** Book swap only: the book the seller wants in exchange. */
  swapWanted?: string;
  /** Mess-leaving bundle only: the items in the bundle. */
  bundleItems?: string[];
}

/** Creates a listing in REVIEW. Trusted sellers (see
 *  src/lib/trust.ts: confirmed deals threshold + verified phone +
 *  account age) go live at once; everyone else waits for review. */
export async function createListing(input: CreateListingInput) {
  const { assertNotSuspended } = await import("@/lib/users");
  await assertNotSuspended(input.sellerId);
  const category = await db.category.findUnique({
    where: { key: input.categoryKey },
  });
  if (!category) throw new Error("Unknown category");
  const { listingSlug } = await import("@/lib/shop");
  const slug = listingSlug(input.title);
  const seller = await db.user.findUnique({
    where: { id: input.sellerId },
    select: {
      confirmedDeals: true,
      phoneVerifiedAt: true,
      createdAt: true,
      suspended: true,
    },
  });
  const { getTrustedDeals } = await import("@/lib/limits");
  const trusted = seller
    ? isTrustedSeller(seller as never, await getTrustedDeals())
    : false;
  const created = await db.listing.create({
    data: {
      slug,
      sellerId: input.sellerId,
      module: (input.module ?? "BOOKS") as never,
      gender: (input.gender ?? null) as never,
      swapWanted: input.swapWanted ?? null,
      bundleItems: input.bundleItems ?? Prisma.JsonNull,
      title: input.title,
      author: input.author ?? null,
      categoryId: (category as { id: string }).id,
      edition: input.edition || null,
      condition: input.condition,
      price: input.price,
      originalPrice: input.originalPrice || null,
      description: input.description,
      status: trusted ? "ACTIVE" : "REVIEW",
      areaId: input.areaId,
      youtubeVideoId: input.youtubeVideoId || null,
      publishedAt: trusted ? new Date() : null,
      images: {
        create: input.images.map((img, i) => ({
          url: img.url,
          source: img.source,
          storageKey: img.storageKey ?? null,
          storageProvider: img.source === "DRIVE" ? "drive" : null,
          storageProviderId:
            img.source === "DRIVE" ? null : (img.providerId ?? null),
          sizeBytes: img.source === "DRIVE" ? null : (img.sizeBytes ?? null),
          width: img.width ?? null,
          height: img.height ?? null,
          isCover: i === 0,
          sortOrder: i,
        })),
      },
    },
    include: { category: true, area: { select: AREA_CHAIN_SELECT } },
  });
  // Orphan tracking: the uploaded photos this listing now uses
  // are attached, so cleanup never deletes them. Drive images
  // have no StoredFile row and are untouched by the mark.
  await markStoredFilesAttached({
    keys: input.images.map((img) => img.storageKey),
    urls: input.images
      .filter((img) => img.source !== "DRIVE")
      .map((img) => img.url),
    attachedType: "Listing",
    attachedId: (created as { id: string }).id,
    uploadedById: input.sellerId,
  });
  return created;
}
