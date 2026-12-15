// HatBodol — favourites (server side).
// Favorite rows are keyed by the composite primary key
// (userId, listingId), so a user can never favourite the same
// listing twice. Only ACTIVE listings can be added; a listing that
// later sells or is hidden stays in the list with its status shown
// and can always be removed.

import db from "@/lib/db";
import { AREA_CHAIN_SELECT } from "@/lib/location-display";
import { toListingCard, type ApiListingCard } from "@/lib/shop";

export const FAVORITES_PER_PAGE = 8;

const listingInclude = {
  category: true,
  area: { select: AREA_CHAIN_SELECT },
  seller: {
    select: {
      id: true,
      name: true,
      firstName: true, displayName: true,
      image: true,
      phoneVerifiedAt: true,
      confirmedDeals: true, createdAt: true, suspended: true,
    },
  },
  images: { orderBy: { sortOrder: "asc" }, take: 1 },
  _count: { select: { proposals: true } },
} as const;

/** Which of these listing ids the user has favourited. */
export async function favoriteIdSet(
  userId: string | null | undefined,
  listingIds: string[],
): Promise<Set<string>> {
  if (!userId || listingIds.length === 0) return new Set();
  const rows = (await db.favorite.findMany({
    where: { userId, listingId: { in: listingIds } },
    select: { listingId: true },
  })) as { listingId: string }[];
  return new Set(rows.map((r) => r.listingId));
}

export interface FavoritesPage {
  items: ApiListingCard[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

/** My favourites, newest first, every status (sold/hidden included
 *  so the owner sees what happened and can remove them). */
export async function listFavorites(
  userId: string,
  page: number,
  perPage = FAVORITES_PER_PAGE,
): Promise<FavoritesPage> {
  const safePage = Math.max(1, page);
  const [total, rows] = await Promise.all([
    db.favorite.count({ where: { userId } }),
    db.favorite.findMany({
      where: { userId },
      include: { listing: { include: listingInclude } },
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * perPage,
      take: perPage,
    }),
  ]);
  return {
    items: (rows as never[]).map((f) =>
      toListingCard((f as { listing: never }).listing as never, true),
    ),
    total,
    page: safePage,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export type ToggleFavoriteResult =
  | { ok: true; favorited: boolean }
  | { ok: false; status: number; error: string };

/** Add when absent (ACTIVE only), remove when present (any status). */
export async function toggleFavorite(
  userId: string,
  listingId: string,
): Promise<ToggleFavoriteResult> {
  const listing = (await db.listing.findUnique({
    where: { id: listingId },
    select: { id: true, status: true },
  })) as { id: string; status: string } | null;
  if (!listing) return { ok: false, status: 404, error: "Listing not found" };

  const existing = await db.favorite.findUnique({
    where: { userId_listingId: { userId, listingId } },
    select: { listingId: true },
  });
  if (existing) {
    await db.favorite.delete({
      where: { userId_listingId: { userId, listingId } },
    });
    return { ok: true, favorited: false };
  }
  if (listing.status !== "ACTIVE") {
    return {
      ok: false,
      status: 409,
      error:
        "এই বিজ্ঞাপনটি এখন সক্রিয় নয়, পছন্দে যোগ করা যাবে না। / This listing is not active, it cannot be favourited.",
    };
  }
  try {
    await db.favorite.create({ data: { userId, listingId } });
  } catch {
    // Composite-key race: another tap created it first. That is the
    // state the user asked for, so report success.
    const again = await db.favorite.findUnique({
      where: { userId_listingId: { userId, listingId } },
      select: { listingId: true },
    });
    if (!again) throw new Error("Could not save favourite");
  }
  return { ok: true, favorited: true };
}
