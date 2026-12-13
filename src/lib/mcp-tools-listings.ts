// HatBodol — MCP listing tools.
// Read: listings_list, listing_get, listings_stats.
// Review: listing_approve, listing_reject, listing_bulk_approve
// (same side effects as the admin review panel: seller
// notification, Telegram review message update, Telegram channel
// post on approve). Manage: listing_hide, listing_reactivate.
// Delete: listing_delete through the shared delete service, so
// image files are removed from their original providers.

import { z } from "zod";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";
import { deleteListingWithImages } from "@/lib/cleanup";
import { MODULE_META } from "@/lib/modules";
import { notifyUser } from "@/lib/push";
import {
  postListingToChannel,
  updateTelegramReviewDecisionMessage,
} from "@/lib/telegram";
import {
  auditMcp,
  err,
  iso,
  pageArgs,
  paged,
  runTool,
  text,
  type GatedTool,
  type McpCtx,
} from "@/lib/mcp-toolkit";

const STATUSES = [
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

interface ListingRow {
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

function toListing(row: ListingRow, full = false) {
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

const listingInclude = {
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

async function loadListing(idOrSlug: string): Promise<ListingRow | null> {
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
async function areaChain(area: ListingRow["area"]) {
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
async function reviewSideEffects(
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

export function registerListingTools(tool: GatedTool, ctx: McpCtx): void {
  tool("listings.read")(
    "listings_list",
    "List listings in any status, newest first, paginated (page, perPage, total). status: ACTIVE, REVIEW, RESERVED, SOLD, ASSUMED_SOLD, EXPIRED, HIDDEN, REJECTED or all (default all). search matches title, slug, id, author and seller name, email or phone. areaSlug or areaId filters by area, module accepts a module key (books, mess_seats, ...) or enum (BOOKS, MESS_SEATS, ...), categoryKey and sellerId also filter.",
    {
      status: z.enum([...STATUSES, "all"]).optional().default("all"),
      search: z.string().optional(),
      areaSlug: z.string().optional(),
      areaId: z.string().optional(),
      module: z.string().optional(),
      categoryKey: z.string().optional(),
      sellerId: z.string().optional(),
      ...pageArgs,
    },
    async ({ status, search, areaSlug, areaId, module, categoryKey, sellerId, page, perPage }) =>
      runTool(async () => {
        const where: Record<string, unknown> = {};
        if (status !== "all") where.status = status;
        if (sellerId) where.sellerId = sellerId;
        if (module) {
          const meta = MODULE_META.find(
            (m) => m.key === module || m.enumValue === module.toUpperCase(),
          );
          if (!meta) return err(`Unknown module '${module}'`);
          where.module = meta.enumValue;
        }
        if (categoryKey) where.category = { key: categoryKey };
        if (areaId) where.areaId = areaId;
        else if (areaSlug) where.area = { slug: areaSlug };
        const q = search?.trim();
        if (q) {
          where.OR = [
            { id: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { title: { contains: q, mode: "insensitive" } },
            { author: { contains: q, mode: "insensitive" } },
            { seller: { name: { contains: q, mode: "insensitive" } } },
            { seller: { firstName: { contains: q, mode: "insensitive" } } },
            { seller: { email: { contains: q, mode: "insensitive" } } },
            { seller: { phone: { contains: q } } },
          ];
        }
        const [items, total] = await Promise.all([
          db.listing.findMany({
            where,
            include: listingInclude,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * perPage,
            take: perPage,
          }),
          db.listing.count({ where }),
        ]);
        return text(
          paged(
            (items as ListingRow[]).map((r) => toListing(r)),
            total,
            page,
            perPage,
          ),
        );
      }),
  );

  tool("listings.read")(
    "listing_get",
    "Full detail of one listing by id or slug, any status: description, images, category, area chain up to division, seller contact (admin view), counts and dates.",
    { idOrSlug: z.string().describe("Listing id or slug") },
    async ({ idOrSlug }) =>
      runTool(async () => {
        const row = await loadListing(idOrSlug);
        if (!row) return err(`No listing '${idOrSlug}'`);
        return text({
          listing: toListing(row, true),
          areaChain: await areaChain(row.area),
        });
      }),
  );

  tool("listings.read")(
    "listings_stats",
    "Listing counts: total, by status, by module, and created today, last 7 days and last 30 days.",
    {},
    async () =>
      runTool(async () => {
        const now = Date.now();
        const day = 24 * 60 * 60 * 1000;
        const [byStatus, byModule, total, today, last7, last30] =
          await Promise.all([
            db.listing.groupBy({ by: ["status"], _count: { _all: true } }),
            db.listing.groupBy({ by: ["module"], _count: { _all: true } }),
            db.listing.count(),
            db.listing.count({
              where: { createdAt: { gte: new Date(now - day) } },
            }),
            db.listing.count({
              where: { createdAt: { gte: new Date(now - 7 * day) } },
            }),
            db.listing.count({
              where: { createdAt: { gte: new Date(now - 30 * day) } },
            }),
          ]);
        const statusCounts: Record<string, number> = {};
        for (const s of STATUSES) statusCounts[s] = 0;
        for (const r of byStatus as { status: string; _count: { _all: number } }[]) {
          statusCounts[r.status] = r._count._all;
        }
        const moduleCounts: Record<string, number> = {};
        for (const r of byModule as { module: string; _count: { _all: number } }[]) {
          moduleCounts[r.module] = r._count._all;
        }
        return text({
          total,
          byStatus: statusCounts,
          byModule: moduleCounts,
          createdLast24h: today,
          createdLast7d: last7,
          createdLast30d: last30,
        });
      }),
  );

  const decide = async (
    idOrSlug: string,
    approved: boolean,
    reason: string,
  ) => {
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
  };

  tool("listings.review")(
    "listing_approve",
    "Approve a listing in REVIEW by id or slug: it becomes ACTIVE and published now, the seller is notified, the Telegram review message is updated and the listing is posted to the Telegram channel when that is enabled. Same side effects as the admin review panel.",
    { idOrSlug: z.string() },
    async ({ idOrSlug }) => runTool(() => decide(idOrSlug, true, "")),
  );

  tool("listings.review")(
    "listing_reject",
    "Reject a listing in REVIEW by id or slug, with an optional reason saved as the review note and sent to the seller. The seller is notified and the Telegram review message is updated, same as the admin review panel. The seller can fix and resubmit.",
    {
      idOrSlug: z.string(),
      reason: z.string().max(500).optional().describe("Reason shown to the seller"),
    },
    async ({ idOrSlug, reason }) =>
      runTool(() => decide(idOrSlug, false, reason?.trim() ?? "")),
  );

  tool("listings.review")(
    "listing_bulk_approve",
    "Approve up to 50 listings in REVIEW at once by id. Ids that are not in REVIEW are skipped and reported. Each approved seller is notified, Telegram messages are updated and channel posts are made, same as admin bulk approve.",
    { ids: z.array(z.string()).min(1).max(50) },
    async ({ ids }) =>
      runTool(async () => {
        const pending = (await db.listing.findMany({
          where: { id: { in: ids }, status: "REVIEW" },
          select: { id: true, sellerId: true, title: true },
        })) as { id: string; sellerId: string; title: string }[];
        const result = await db.listing.updateMany({
          where: { id: { in: ids }, status: "REVIEW" },
          data: { status: "ACTIVE", publishedAt: new Date() },
        });
        await auditMcp(ctx.keyName, "listing.approve.bulk", "Listing", null, {
          ids,
          approved: result.count,
        });
        for (const row of pending) {
          await reviewSideEffects(row, true, "");
        }
        const approvedIds = new Set(pending.map((r) => r.id));
        return text({
          ok: true,
          approved: result.count,
          approvedIds: [...approvedIds],
          skippedIds: ids.filter((id) => !approvedIds.has(id)),
        });
      }),
  );

  tool("listings.manage")(
    "listing_hide",
    "Hide a listing by id or slug: status becomes HIDDEN and it leaves the public feed. Reversible with listing_reactivate. Optional reason is audit-logged.",
    {
      idOrSlug: z.string(),
      reason: z.string().max(500).optional(),
    },
    async ({ idOrSlug, reason }) =>
      runTool(async () => {
        const row = await loadListing(idOrSlug);
        if (!row) return err(`No listing '${idOrSlug}'`);
        await db.listing.update({
          where: { id: row.id },
          data: { status: "HIDDEN" },
        });
        await auditMcp(ctx.keyName, "listing.hide", "Listing", row.id, {
          reason: reason?.trim() || null,
          fromStatus: row.status,
        });
        return text({ ok: true, id: row.id, slug: row.slug, status: "HIDDEN" });
      }),
  );

  tool("listings.manage")(
    "listing_reactivate",
    "Reactivate a HIDDEN listing by id or slug: status becomes ACTIVE and it is published again. Only hidden listings can be reactivated this way.",
    { idOrSlug: z.string() },
    async ({ idOrSlug }) =>
      runTool(async () => {
        const row = await loadListing(idOrSlug);
        if (!row) return err(`No listing '${idOrSlug}'`);
        if (row.status !== "HIDDEN") {
          return err(`Listing is ${row.status}; only a HIDDEN listing can be reactivated.`);
        }
        await db.listing.update({
          where: { id: row.id },
          data: { status: "ACTIVE", publishedAt: new Date() },
        });
        await auditMcp(ctx.keyName, "listing.unhide", "Listing", row.id, {});
        return text({ ok: true, id: row.id, slug: row.slug, status: "ACTIVE" });
      }),
  );

  tool("listings.delete")(
    "listing_delete",
    "Permanently delete a listing by id or slug through the shared delete service: the listing row and every uploaded image file are removed from their original storage providers. This cannot be undone. Optional reason is audit-logged.",
    {
      idOrSlug: z.string(),
      reason: z.string().max(500).optional(),
    },
    async ({ idOrSlug, reason }) =>
      runTool(async () => {
        const row = await loadListing(idOrSlug);
        if (!row) return err(`No listing '${idOrSlug}'`);
        const result = await deleteListingWithImages(
          row.id,
          null,
          reason?.trim() || null,
          { mcpKey: ctx.keyName, title: row.title, slug: row.slug },
        );
        return text({ ok: true, id: row.id, slug: row.slug, status: "DELETED", ...result });
      }),
  );
}
