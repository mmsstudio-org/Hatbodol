// HatBodol — admin review queue.
// GET /api/admin/review?page=1&perPage=10 — listings with status
//   REVIEW, oldest first, with seller, category, area and cover.
// POST /api/admin/review/bulk { ids, action: "approve" } — bulk
//   approve, used by the queue's bulk button.

import { after } from "next/server";
import { AREA_CHAIN_SELECT, locationParts, type AreaChainNode } from "@/lib/location-display";
import { effectiveDisplayName } from "@/lib/display-name";
import { adminSession, pageParams } from "@/lib/admin-guard";
import db from "@/lib/db";
import { notifyUser } from "@/lib/push";
import { isTrustedSeller } from "@/lib/trust";
import { LISTING_SORTS, listingOrderBy, parseSort } from "@/lib/listing-sort";
import {
  postListingToChannel,
  updateTelegramReviewDecisionMessage,
} from "@/lib/telegram";

const sellerSelect = {
  id: true,
  firstName: true, displayName: true,
  name: true,
  phoneVerifiedAt: true,
  confirmedDeals: true,
  createdAt: true,
  suspended: true,
};

function toQueueItem(row: {
  id: string;
  slug: string;
  title: string;
  author: string;
  price: number;
  originalPrice: number | null;
  description: string;
  flagReasons: string[];
  reportCount: number;
  resubmitCount: number;
  createdAt: Date;
  category: { key: string; labelBn: string; labelEn: string };
  area: AreaChainNode;
  seller: {
    id: string;
    firstName: string | null;
    name: string | null;
    phoneVerifiedAt: Date | null;
    confirmedDeals: number;
    createdAt: Date;
    suspended: boolean;
  };
  module?: string;
  images: { url: string }[];
}) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    author: row.author,
    price: row.price,
    originalPrice: row.originalPrice,
    description: row.description,
    flagReasons: row.flagReasons,
    reportCount: row.reportCount,
    resubmitCount: row.resubmitCount ?? 0,
    createdAt: row.createdAt.toISOString(),
    categoryKey: row.category.key,
    categoryBn: row.category.labelBn,
    categoryEn: row.category.labelEn,
    areaBn: row.area.nameBn,
    areaEn: row.area.nameEn,
    upazilaBn: locationParts(row.area)?.upazilaBn ?? null,
    upazilaEn: locationParts(row.area)?.upazilaEn ?? null,
    districtBn: locationParts(row.area)?.districtBn ?? null,
    districtEn: locationParts(row.area)?.districtEn ?? null,
    sellerId: row.seller.id,
    sellerName: effectiveDisplayName(row.seller) || "",
    sellerPhoneVerified: Boolean(row.seller.phoneVerifiedAt),
    sellerDeals: row.seller.confirmedDeals,
    // Server-computed trust: deals + verified phone + account age.
    // A new seller is never trusted on phone verification alone.
    sellerTrusted: isTrustedSeller(row.seller),
    module: row.module ?? "BOOKS",
    coverUrl: row.images[0]?.url ?? null,
  };
}

function searchParamsSort(request: Request): string {
  const raw = new URL(request.url).searchParams.get("sort");
  return raw && (LISTING_SORTS as readonly string[]).includes(raw)
    ? raw
    : "oldest";
}

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.review" });
  if (!gate.ok) return gate.response;
  const { page, perPage } = pageParams(request, 10);
  // Queue order is oldest first unless the admin picks a sort.
  const sort = parseSort(searchParamsSort(request));
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const MODULES = [
    "BOOKS",
    "NEW_BOOKS",
    "MESS_SEATS",
    "HOUSEHOLD_ITEMS",
    "MESS_LEAVING",
    "GIVEAWAY",
    "BOOK_SWAP",
  ] as const;
  const rawModule = (searchParams.get("module") ?? "all")
    .trim()
    .toUpperCase();
  const moduleFilter =
    rawModule === "ALL" ||
    !(MODULES as readonly string[]).includes(rawModule)
      ? "ALL"
      : rawModule;
  const searchWhere: Record<string, unknown> = {
    status: "REVIEW",
  };
  if (q) {
    const digits = q.replace(/\D/g, "");
    searchWhere.OR = [
      { id: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { title: { contains: q, mode: "insensitive" } },
      { author: { contains: q, mode: "insensitive" } },
      { seller: { name: { contains: q, mode: "insensitive" } } },
      { seller: { firstName: { contains: q, mode: "insensitive" } } },
      { seller: { email: { contains: q, mode: "insensitive" } } },
      { seller: { phone: { contains: q } } },
      ...(digits && digits !== q
        ? [{ seller: { phone: { contains: digits } } }]
        : []),
    ];
  }
  const where: Record<string, unknown> = { ...searchWhere };
  if (moduleFilter !== "ALL") where.module = moduleFilter;
  const [items, total, moduleGrouped] = await Promise.all([
    db.listing.findMany({
      where,
      include: {
        category: true,
        area: { select: AREA_CHAIN_SELECT },
        seller: { select: sellerSelect },
        images: { orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1 },
      },
      orderBy: listingOrderBy(sort),
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.listing.count({ where }),
    db.listing.groupBy({
      by: ["module"],
      where: searchWhere,
      _count: { _all: true },
    }),
  ]);
  const moduleCounts: Record<string, number> = { all: 0 };
  for (const row of moduleGrouped as {
    module: string;
    _count: { _all: number };
  }[]) {
    moduleCounts[row.module.toLowerCase()] = row._count._all;
    moduleCounts.all += row._count._all;
  }
  return Response.json({
    moduleCounts,
    items: (items as never[]).map((r) =>
      toQueueItem(r as never as Parameters<typeof toQueueItem>[0]),
    ),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "admin.review" });
  if (!gate.ok) return gate.response;
  let body: { ids?: unknown; action?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (body.action !== "approve" || !Array.isArray(body.ids)) {
    return Response.json(
      { error: "ids array and action approve are required" },
      { status: 400 },
    );
  }
  const ids = (body.ids as unknown[]).filter(
    (v): v is string => typeof v === "string",
  );
  if (ids.length === 0 || ids.length > 50) {
    return Response.json(
      { error: "ids must hold 1 to 50 items" },
      { status: 400 },
    );
  }
  // Only listings that were REVIEW right now get approved (and
  // channel-posted below); already-live ids are never re-posted.
  const pending = await db.listing.findMany({
    where: { id: { in: ids }, status: "REVIEW" },
    select: { id: true, sellerId: true, title: true },
  });
  const approved = await db.listing.updateMany({
    where: { id: { in: ids }, status: "REVIEW" },
    data: { status: "ACTIVE", publishedAt: new Date() },
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "listing.approve.bulk",
      entityType: "Listing",
      entityId: null,
      details: { ids, approved: approved.count },
    },
  });
  // Approved listings also go to the Telegram channel (public info
  // only). Fire-and-forget: a channel failure never breaks approval.
  for (const row of pending) {
    after(async () => {
      await notifyUser({
        userId: row.sellerId,
        type: "LISTING_APPROVED",
        titleBn: "আপনার বিজ্ঞাপন অনুমোদিত হয়েছে",
        titleEn: "Your listing was approved",
        bodyBn: row.title,
        bodyEn: row.title,
        listingId: row.id,
      }).catch(() => undefined);
      await updateTelegramReviewDecisionMessage(row.id, true);
      await postListingToChannel(row.id);
    });
  }
  return Response.json({ approved: approved.count });
}
