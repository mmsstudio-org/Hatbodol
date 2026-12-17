// HatBadal — cached public data reads (see docs/cache.md).
//
// Anonymous, public data only: home stats, category counts,
// module flags, listing feeds, gallery, blog list and the new
// books catalogue. Each read is a Next.js "use cache" function
// with a long lifetime (revalidate after 1 day, expire after 7)
// and a tag from src/lib/cache-tags.ts. Mutations expire the tag
// immediately (src/lib/revalidate-public.ts), and the Purge
// Cache button in Site Settings expires every tag, so the long
// lifetime never serves stale public data after a known change.
//
// Personal data is never cached here: listing cards are cached
// with isFavorite=false and the route overlays the viewer's
// favorites afterwards. Search queries bypass the cache in the
// routes, so one-off searches do not fill it with variants.

import { cacheLife, cacheTag } from "next/cache";
import db from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { listAvailableAddresses } from "@/lib/addresses";
import { getPublicListings, type ListingFilters } from "@/lib/listings";
import { toListingCard, type ApiListingCard } from "@/lib/shop";
import {
  galleryOrderBy,
  toGalleryCard,
  type GalleryCard,
  type GalleryRow,
  type GallerySort,
  type GalleryType,
} from "@/lib/gallery";
import { toBlogCard, type ApiBlogCard, type BlogPostRow } from "@/lib/blog";
import { sortByModuleOrder, type ModuleFlagInfo } from "@/lib/modules";

// Shared lifetime for public data: fresh enough for a marketplace
// feed, long enough that the database is not hit per visitor.
// Mutations expire tags at once, so this is only the backstop
// for changes made outside the app (direct database edits).
const PUBLIC_LIFE = { stale: 300, revalidate: 86400, expire: 604800 };

export async function getHomeStatsCached(): Promise<{
  activeListings: number;
  students: number;
  areas: number;
  completedExchanges: number;
}> {
  "use cache";
  cacheLife(PUBLIC_LIFE);
  cacheTag(CACHE_TAGS.homeData, CACHE_TAGS.listings);
  const [activeListings, students, completedExchanges, addresses] =
    await Promise.all([
      db.listing.count({ where: { status: "ACTIVE" } }),
      db.user.count(),
      db.listing.count({ where: { status: "SOLD" } }),
      listAvailableAddresses(),
    ]);
  const areas = addresses.filter((a) => a.level === "AREA").length;
  return { activeListings, students, areas, completedExchanges };
}

export interface PublicCategory {
  key: string;
  labelBn: string;
  labelEn: string;
  count: number;
}

export async function getPublicCategoriesCached(): Promise<PublicCategory[]> {
  "use cache";
  cacheLife(PUBLIC_LIFE);
  cacheTag(CACHE_TAGS.homeData, CACHE_TAGS.listings);
  const [rows, counts] = await Promise.all([
    db.category.findMany({
      where: { isEnabled: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, key: true, labelBn: true, labelEn: true },
    }),
    db.listing.groupBy({
      by: ["categoryId"],
      where: { status: "ACTIVE", module: "BOOKS" },
      _count: { _all: true },
    }),
  ]);
  const byCategory = new Map(
    (counts as { categoryId: string; _count: { _all: number } }[]).map(
      (c) => [c.categoryId, c._count._all],
    ),
  );
  return (
    rows as { id: string; key: string; labelBn: string; labelEn: string }[]
  ).map((r) => ({
    key: r.key,
    labelBn: r.labelBn,
    labelEn: r.labelEn,
    count: byCategory.get(r.id) ?? 0,
  }));
}

export async function getModuleFlagsCached(): Promise<ModuleFlagInfo[]> {
  "use cache";
  cacheLife(PUBLIC_LIFE);
  cacheTag(CACHE_TAGS.homeData);
  const rows = await db.moduleFlag.findMany({ orderBy: { key: "asc" } });
  return sortByModuleOrder(rows).map(
    (r: {
      key: string;
      labelBn: string;
      labelEn: string;
      isEnabled: boolean;
      isLocked: boolean;
    }) => ({
      key: r.key,
      labelBn: r.labelBn,
      labelEn: r.labelEn,
      isEnabled: r.isEnabled,
      isLocked: r.isLocked,
    }),
  );
}

export interface PublicFeed {
  items: ApiListingCard[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

/**
 * Anonymous listing feed. Arguments are the cache key, so the
 * route passes normalised primitives only. Favorites are NOT
 * part of this result; the route overlays them per viewer.
 */
export async function getPublicFeedCached(
  filters: ListingFilters,
  page: number,
  perPage: number,
): Promise<PublicFeed> {
  "use cache";
  cacheLife(PUBLIC_LIFE);
  cacheTag(CACHE_TAGS.listings, CACHE_TAGS.homeData);
  const result = await getPublicListings(filters, page, perPage);
  return {
    items: (result.items as never[]).map((l) => toListingCard(l as never)),
    total: result.total,
    page: result.page,
    perPage: result.perPage,
    totalPages: result.totalPages,
  };
}

export async function getPublicGalleryCached(
  type: GalleryType | null,
  sort: GallerySort,
  page: number,
  perPage: number,
): Promise<{
  items: GalleryCard[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}> {
  "use cache";
  cacheLife(PUBLIC_LIFE);
  cacheTag(CACHE_TAGS.gallery, CACHE_TAGS.homeData);
  const where: Record<string, unknown> = { isPublished: true };
  if (type) where.type = type;
  const [items, total] = await Promise.all([
    db.galleryItem.findMany({
      where,
      orderBy: galleryOrderBy(sort),
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.galleryItem.count({ where }),
  ]);
  return {
    items: (items as GalleryRow[]).map(toGalleryCard),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getPublicBlogListCached(
  category: string,
  page: number,
  perPage: number,
): Promise<{
  items: ApiBlogCard[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  categories: { category: string; count: number }[];
}> {
  "use cache";
  cacheLife(PUBLIC_LIFE);
  cacheTag(CACHE_TAGS.blog);
  const where: Record<string, unknown> = { status: "PUBLISHED" };
  if (category) where.category = category;
  const [items, total, categories] = await Promise.all([
    db.blogPost.findMany({
      where,
      include: { author: { select: { name: true, firstName: true, displayName: true } } },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.blogPost.count({ where }),
    db.blogPost.groupBy({
      by: ["category"],
      where: { status: "PUBLISHED" },
      _count: { category: true },
      orderBy: { category: "asc" },
    }),
  ]);
  return {
    items: (items as BlogPostRow[]).map(toBlogCard),
    total,
    page,
    perPage,
    totalPages: Math.ceil(total / perPage),
    categories: (
      categories as { category: string; _count: { category: number } }[]
    ).map((c) => ({ category: c.category, count: c._count.category })),
  };
}

export interface PublicNewBook {
  id: string;
  title: string;
  author: string;
  publisher: string;
  price: number;
  mrp: number;
  stock: number;
  status: string;
  coverIndex: number;
  sectionKey: string;
  sectionBn: string;
  sectionEn: string;
  createdAt: string;
}

export async function getPublicNewBooksCached(
  section: string,
  page: number,
  perPage: number,
): Promise<{
  items: PublicNewBook[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}> {
  "use cache";
  cacheLife(PUBLIC_LIFE);
  cacheTag(CACHE_TAGS.newBooks, CACHE_TAGS.homeData);
  const where: Record<string, unknown> = {};
  if (section && section !== "all") where.section = { key: section };
  const [items, total] = await Promise.all([
    db.newBook.findMany({
      where,
      include: { section: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.newBook.count({ where }),
  ]);
  return {
    items: (
      items as {
        id: string;
        title: string;
        author: string;
        publisher: string;
        price: number;
        mrp: number;
        stock: number;
        status: string;
        coverIndex: number;
        createdAt: Date;
        section: { key: string; labelBn: string; labelEn: string };
      }[]
    ).map((b) => ({
      id: b.id,
      title: b.title,
      author: b.author,
      publisher: b.publisher,
      price: b.price,
      mrp: b.mrp,
      stock: b.stock,
      status: b.status,
      coverIndex: b.coverIndex,
      sectionKey: b.section.key,
      sectionBn: b.section.labelBn,
      sectionEn: b.section.labelEn,
      createdAt: b.createdAt.toISOString(),
    })),
    total,
    page,
    perPage,
    totalPages: Math.ceil(total / perPage),
  };
}
