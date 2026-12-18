// HatBadal — listing read queries.
// Split out of src/lib/listings.ts; behaviour unchanged.

import db from "@/lib/db";
import { AREA_CHAIN_SELECT } from "@/lib/location-display";
import { listingOrderBy, type ListingSort } from "@/lib/listing-sort";
import { buyerSelect, sellerSelect, type ListingFilters } from "./shared";

export async function getPublicListings(
  filters: ListingFilters,
  page = 1,
  perPage = 20,
) {
  const where: Record<string, unknown> = { status: "ACTIVE" };
  if (filters.module) {
    where.module = filters.module as never;
  }
  if (filters.categoryKey) {
    where.category = { key: filters.categoryKey };
  }
  if (filters.areaId) where.areaId = filters.areaId;
  if (filters.areaIds) where.areaId = { in: filters.areaIds };
  if (filters.condition) where.condition = filters.condition;
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {
      ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
    };
  }
  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search, mode: "insensitive" } },
      { author: { contains: filters.search, mode: "insensitive" } },
    ];
  }
  const orderBy = listingOrderBy(filters.sort ?? "newest");
  const [items, total] = await Promise.all([
    db.listing.findMany({
      where,
      include: {
        category: true,
        area: { select: AREA_CHAIN_SELECT },
        seller: { select: sellerSelect },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { proposals: true } },
      },
      orderBy,
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.listing.count({ where }),
  ]);
  return { items, total, page, perPage, totalPages: Math.ceil(total / perPage) };
}

export async function getListingBySlug(slug: string) {
  return db.listing.findUnique({
    where: { slug },
    include: {
      category: true,
      area: { select: AREA_CHAIN_SELECT },
      seller: { select: sellerSelect },
      images: { orderBy: { sortOrder: "asc" } },
      proposals: {
        include: { buyer: { select: buyerSelect } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function getMyListings(sellerId: string, status?: string) {
  return db.listing.findMany({
    where: { sellerId, ...(status ? { status: status as never } : {}) },
    include: {
      category: true,
      area: { select: AREA_CHAIN_SELECT },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      proposals: { include: { buyer: { select: buyerSelect } } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** Full detail row: seller phone is included here on purpose, but the
 *  API route only reveals it to the accepted / reserved buyer. */
export async function getListingById(id: string) {
  return db.listing.findUnique({
    where: { id },
    include: {
      category: true,
      area: { select: AREA_CHAIN_SELECT },
      seller: {
        select: {
          id: true,
          name: true,
          firstName: true, displayName: true,
          image: true,
          phone: true,
          phoneVerifiedAt: true,
          confirmedDeals: true, createdAt: true, suspended: true,
        },
      },
      images: { orderBy: { sortOrder: "asc" } },
      proposals: {
        include: {
          buyer: {
            select: {
              id: true,
              name: true,
              firstName: true, displayName: true,
              image: true,
              phone: true,
              phoneVerifiedAt: true,
              confirmedDeals: true, createdAt: true, suspended: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      // Buyer ids blocked on this listing. The API route only
      // exposes the viewer's own block state and, to the seller,
      // a per-proposal flag; the raw list never leaves the server.
      listingBlocks: { select: { buyerId: true } },
    },
  });
}

export async function bumpViewCount(id: string) {
  await db.listing.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  }).catch(() => undefined);
}

const MY_TABS = {
  active: ["ACTIVE"],
  reserved: ["RESERVED"],
  sold: ["SOLD"],
  review: ["REVIEW", "REJECTED"],
  assumed: ["ASSUMED_SOLD", "EXPIRED", "HIDDEN"],
} as const;

export type MyListingsTab = keyof typeof MY_TABS;

/** Paged my-listings with per-tab counts, for /api/my-listings. */
export async function getMyListingsPaged(
  sellerId: string,
  tab: MyListingsTab = "active",
  page = 1,
  perPage = 10,
  sort: ListingSort = "newest",
) {
  const statuses = MY_TABS[tab];
  const where = { sellerId, status: { in: statuses as never } };
  const [items, total, counts] = await Promise.all([
    db.listing.findMany({
      where,
      include: {
        category: true,
        area: { select: AREA_CHAIN_SELECT },
        seller: { select: sellerSelect },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        proposals: {
          include: { buyer: { select: buyerSelect } },
          orderBy: listingOrderBy(sort),
        },
        listingBlocks: { select: { buyerId: true } },
        _count: { select: { proposals: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.listing.count({ where }),
    Promise.all(
      (Object.keys(MY_TABS) as MyListingsTab[]).map((t) =>
        db.listing.count({
          where: { sellerId, status: { in: MY_TABS[t] as never } },
        }),
      ),
    ).then((arr) =>
      Object.fromEntries(
        (Object.keys(MY_TABS) as MyListingsTab[]).map((t, i) => [t, arr[i]]),
      ) as Record<MyListingsTab, number>,
    ),
  ]);
  return { items, total, page, perPage, totalPages: Math.ceil(total / perPage), counts };
}

/** Public profile history: active, reserved and sold listings,
 *  newest first. Review, rejected, hidden and expired listings
 *  stay private. */
export async function getUserActiveListings(
  sellerId: string,
  page = 1,
  perPage = 8,
) {
  const where = {
    sellerId,
    status: { in: ["ACTIVE", "RESERVED", "SOLD", "ASSUMED_SOLD"] as never },
  };
  const [items, total] = await Promise.all([
    db.listing.findMany({
      where,
      include: {
        category: true,
        area: { select: AREA_CHAIN_SELECT },
        seller: { select: sellerSelect },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { proposals: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.listing.count({ where }),
  ]);
  return { items, total, page, perPage, totalPages: Math.ceil(total / perPage) };
}
