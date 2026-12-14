// HatBodol — MCP listing tools: shared row mapping and review
// side effects.

import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";
import { notifyUser } from "@/lib/push";
import {
  postListingToChannel,
  updateTelegramReviewDecisionMessage,
} from "@/lib/telegram";
import {
  auditMcp, err, iso, text, type McpCtx,
} from "@/lib/mcp-toolkit";

export const STATUSES = [
  "REVIEW",
  "ACTIVE",
  "RESERVED",
  "SOLD",
  "ASSUMED_SOLD",
  "EXPIRED",
  "HIDDEN",
  "REJECTED",
] as const;

const sellerSelect = {
  id: true,
  firstName: true, displayName: true,
  name: true,
  email: true,
  phone: true,
  phoneVerifiedAt: true,
  confirmedDeals: true,
  suspended: true,
};

export interface ListingRow {
  id: string;
  slug: string;
  module: string;
  gender: string | null;
  swapWanted: string | null;
  bundleItems: unknown;
  title: string;
  author: string | null;
  classExam: string | null;
  edition: string | null;
  condition: string;
  price: number;
  originalPrice: number | null;
  description: string;
  descriptionEn: string | null;
  status: string;
  youtubeVideoId: string | null;
  viewCount: number;
  reportCount: number;
  reviewNote: string | null;
  resubmitCount: number;
  flagReasons: string[];
  publishedAt: Date | null;
  reservedUntil: Date | null;
  soldAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  category: { key: string; labelBn: string; labelEn: string };
  area: {
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
    level: string;
    parentId: string | null;
  };
  seller: {
    id: string;
    firstName: string | null;
    name: string | null;
    email: string | null;
    phone: string | null;
    phoneVerifiedAt: Date | null;
    confirmedDeals: number;
    suspended: boolean;
  };
  images: { id: string; url: string; source: string; isCover: boolean; sortOrder: number }[];
  _count?: { proposals: number; reports: number; favorites: number };
}

export function toListing(row: ListingRow, full = false) {
  const base = {
    id: row.id,
    slug: row.slug,
    module: row.module,
    title: row.title,
    author: row.author,
    price: row.price,
    originalPrice: row.originalPrice,
    condition: row.condition,
    status: row.status,
    categoryKey: row.category.key,
    categoryBn: row.category.labelBn,
    categoryEn: row.category.labelEn,
    areaId: row.area.id,
    areaSlug: row.area.slug,
    areaBn: row.area.nameBn,
    areaEn: row.area.nameEn,
    sellerId: row.seller.id,
    sellerName: effectiveDisplayName(row.seller) || "",
    coverUrl: row.images[0]?.url ?? null,
    reportCount: row.reportCount,
    resubmitCount: row.resubmitCount ?? 0,
    createdAt: iso(row.createdAt),
    publishedAt: iso(row.publishedAt),
  };
  if (!full) {
    return {
      ...base,
      proposalsCount: row._count?.proposals ?? null,
      reportsCount: row._count?.reports ?? null,
    };
  }
  return {
    ...base,
    gender: row.gender,
    swapWanted: row.swapWanted,
    bundleItems: row.bundleItems,
    classExam: row.classExam,
    edition: row.edition,
    description: row.description,
    descriptionEn: row.descriptionEn,
    youtubeVideoId: row.youtubeVideoId,
    viewCount: row.viewCount,
    reviewNote: row.reviewNote,
    flagReasons: row.flagReasons,
    reservedUntil: iso(row.reservedUntil),
    soldAt: iso(row.soldAt),
    expiresAt: iso(row.expiresAt),
    updatedAt: iso(row.updatedAt),
    sellerEmail: row.seller.email,
    sellerPhone: row.seller.phone,
    sellerPhoneVerified: Boolean(row.seller.phoneVerifiedAt),
    sellerDeals: row.seller.confirmedDeals,
    sellerSuspended: row.seller.suspended,
    images: row.images.map((img) => ({
      id: img.id,
      url: img.url,
      source: img.source,
      isCover: img.isCover,
      sortOrder: img.sortOrder,
    })),
    proposalsCount: row._count?.proposals ?? null,
    reportsCount: row._count?.reports ?? null,
    favoritesCount: row._count?.favorites ?? null,
  };
}

export const listingInclude = {
  category: { select: { key: true, labelBn: true, labelEn: true } },
  area: {
    select: {
      id: true,
      slug: true,
      nameBn: true,
      nameEn: true,
      level: true,
      parentId: true,
    },
  },
  seller: { select: sellerSelect },
  images: {
    orderBy: { sortOrder: "asc" as const },
    select: { id: true, url: true, source: true, isCover: true, sortOrder: true },
  },
  _count: { select: { proposals: true, reports: true, favorites: true } },
};

export async function loadListing(idOrSlug: string): Promise<ListingRow | null> {
  const byId = (await db.listing.findUnique({
    where: { id: idOrSlug },
    include: listingInclude,
  })) as ListingRow | null;
  if (byId) return byId;
  return (await db.listing.findUnique({
    where: { slug: idOrSlug },
    include: listingInclude,
  })) as ListingRow | null;
}

/** Area chain from the listing area up to the division. */
export async function areaChain(area: ListingRow["area"]) {
  const chain = [
    {
      id: area.id,
      slug: area.slug,
      nameBn: area.nameBn,
      nameEn: area.nameEn,
      level: area.level,
    },
  ];
  let parentId = area.parentId;
  while (parentId) {
    const parent = (await db.addressNode.findUnique({
      where: { id: parentId },
      select: {
        id: true,
        slug: true,
        nameBn: true,
        nameEn: true,
        level: true,
        parentId: true,
      },
    })) as ListingRow["area"] | null;
    if (!parent) break;
    chain.push({
      id: parent.id,
      slug: parent.slug,
      nameBn: parent.nameBn,
      nameEn: parent.nameEn,
      level: parent.level,
    });
    parentId = parent.parentId;
  }
  return chain;
}

/** Seller notification + Telegram side effects, same as the
 *  admin review decision. Failures never undo the decision. */
export async function reviewSideEffects(
  listing: { id: string; sellerId: string; title: string },
  approved: boolean,
  reason: string,
): Promise<void> {
  await notifyUser({
    userId: listing.sellerId,
    type: approved ? "LISTING_APPROVED" : "LISTING_REJECTED",
    titleBn: approved
      ? "আপনার বিজ্ঞাপন অনুমোদিত হয়েছে"
      : "আপনার বিজ্ঞাপন প্রত্যাখ্যান করা হয়েছে",
    titleEn: approved ? "Your listing was approved" : "Your listing was rejected",
    bodyBn: approved ? listing.title : reason || null,
    bodyEn: approved ? listing.title : reason || null,
    listingId: listing.id,
  }).catch(() => undefined);
  await updateTelegramReviewDecisionMessage(listing.id, approved).catch(
    () => undefined,
  );
  if (approved) {
    await postListingToChannel(listing.id).catch(() => undefined);
  }
}


export async function decide(
  ctx: McpCtx,
  idOrSlug: string,
  approved: boolean,
  reason: string,
) {
  const row = await loadListing(idOrSlug);
  if (!row) return err(`No listing '${idOrSlug}'`);
  if (row.status !== "REVIEW") {
    return err(
      `Listing is ${row.status}, not awaiting review. Only REVIEW listings can be approved or rejected.`,
    );
  }
  await db.listing.update({
    where: { id: row.id },
    data: approved
      ? { status: "ACTIVE", publishedAt: new Date() }
      : { status: "REJECTED", reviewNote: reason || null },
  });
  await auditMcp(
    ctx.keyName,
    approved ? "listing.approve" : "listing.reject",
    "Listing",
    row.id,
    { reason: reason || null, title: row.title },
  );
  await reviewSideEffects(
    { id: row.id, sellerId: row.seller.id, title: row.title },
    approved,
    reason,
  );
  return text({
    ok: true,
    id: row.id,
    slug: row.slug,
    status: approved ? "ACTIVE" : "REJECTED",
  });
}
