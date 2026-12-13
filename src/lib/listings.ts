// HatBodol — listing data access.
// Public listings never expose the seller's name, address or phone;
// only first name, phone-verified status and confirmed-deal count.
// Reserve = Pending Sale for 72 hours. After 72h with no action the
// listing becomes ASSUMED_SOLD and never auto-reactivates; the seller
// can reactivate it within 7 days.

import db from "@/lib/db";
import { notifyUser } from "@/lib/push";

export const RESERVE_HOURS = 72;
export const REACTIVATE_DAYS = 7;

export interface ListingFilters {
  categoryKey?: string;
  areaId?: string;
  /** Phase 4: restrict the feed to these area ids (module scope). */
  areaIds?: string[];
  status?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: "NEW" | "GOOD" | "FAIR";
  sort?: "newest" | "price_asc" | "price_desc";
  /** Phase 4: Listing.module enum value, e.g. "MESS_SEATS". */
  module?: string;
}

const sellerSelect = {
  id: true,
  firstName: true,
  name: true,
  image: true,
  phoneVerifiedAt: true,
  confirmedDeals: true,
};

// Buyer phone is selected only so the proposal mapper can reveal
// it to the seller after accept/reserve. It is never serialized
// for pending proposals or public views.
const buyerSelect = { ...sellerSelect, phone: true };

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
  const orderBy =
    filters.sort === "price_asc"
      ? { price: "asc" as const }
      : filters.sort === "price_desc"
        ? { price: "desc" as const }
        : { createdAt: "desc" as const };
  const [items, total] = await Promise.all([
    db.listing.findMany({
      where,
      include: {
        category: true,
        area: true,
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
      area: true,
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
      area: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      proposals: { include: { buyer: { select: buyerSelect } } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** Reserve exactly one buyer per listing. */
export async function reserveListing(
  listingId: string,
  proposalId: string,
  sellerId: string,
) {
  const now = new Date();
  const reservedUntil = new Date(now.getTime() + RESERVE_HOURS * 60 * 60 * 1000);
  return db.$transaction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (tx: any) => {
    const listing = await tx.listing.findUnique({ where: { id: listingId } });
    if (!listing || (listing as { sellerId: string }).sellerId !== sellerId) {
      throw new Error("Listing not found or not yours");
    }
    if ((listing as { status: string }).status !== "ACTIVE") {
      throw new Error("Only an active listing can be reserved");
    }
    const proposal = await tx.proposal.findUnique({ where: { id: proposalId } });
    if (!proposal || (proposal as { listingId: string }).listingId !== listingId) {
      throw new Error("Proposal does not belong to this listing");
    }
    await tx.proposal.update({
      where: { id: proposalId },
      data: { status: "RESERVED", reservedAt: now, sellerContactRevealed: true },
    });
    return tx.listing.update({
      where: { id: listingId },
      data: {
        status: "RESERVED",
        reservedAt: now,
        reservedUntil,
        reservedProposalId: proposalId,
      },
    });
  });
}

export async function releaseListing(listingId: string, sellerId: string) {
  return db.$transaction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (tx: any) => {
    const listing = await tx.listing.findUnique({ where: { id: listingId } });
    if (!listing || (listing as { sellerId: string }).sellerId !== sellerId) {
      throw new Error("Listing not found or not yours");
    }
    const reservedId = (listing as { reservedProposalId: string | null }).reservedProposalId;
    if (reservedId) {
      await tx.proposal.update({
        where: { id: reservedId },
        data: { status: "RELEASED" },
      });
    }
    return tx.listing.update({
      where: { id: listingId },
      data: {
        status: "ACTIVE",
        reservedAt: null,
        reservedUntil: null,
        reservedProposalId: null,
      },
    });
  });
}

export async function markListingSold(listingId: string, userId: string) {
  const listing = await db.listing.findUnique({ where: { id: listingId } });
  if (!listing) throw new Error("Listing not found");
  const l = listing as {
    sellerId: string;
    reservedProposalId: string | null;
    title: string;
  };
  const isSeller = l.sellerId === userId;
  const isReservedBuyer =
    l.reservedProposalId !== null &&
    (await db.proposal.findUnique({ where: { id: l.reservedProposalId } }).then(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (p: any) => (p as { buyerId: string } | null)?.buyerId === userId,
    ));
  if (!isSeller && !isReservedBuyer) {
    throw new Error("Only the seller or the reserved buyer can mark it sold");
  }
  // Marking sold completes the deal: the reserved proposal becomes
  // DONE and both sides gain one confirmed deal (which is what
  // promotes a user to trusted after 2 deals).
  const reservedId = l.reservedProposalId;
  const updated = await db.$transaction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (tx: any) => {
    const updated = await tx.listing.update({
      where: { id: listingId },
      data: { status: "SOLD", soldAt: new Date() },
    });
    if (reservedId) {
      const proposal = await tx.proposal.findUnique({ where: { id: reservedId } });
      if (proposal) {
        await tx.proposal.update({
          where: { id: reservedId },
          data: { status: "DONE", completedAt: new Date() },
        });
        await tx.user.update({
          where: { id: l.sellerId },
          data: { confirmedDeals: { increment: 1 } },
        });
        await tx.user.update({
          where: { id: (proposal as { buyerId: string }).buyerId },
          data: { confirmedDeals: { increment: 1 } },
        });
      }
    }
    return updated;
  });
  // Tell the other party the deal completed (in-app + push).
  if (reservedId) {
    const proposal = await db.proposal.findUnique({
      where: { id: reservedId },
      select: { buyerId: true },
    });
    const buyerId = (proposal as { buyerId: string } | null)?.buyerId;
    const notifyTarget = isSeller ? buyerId : l.sellerId;
    if (notifyTarget) {
      await notifyUser({
        userId: notifyTarget,
        type: "RESERVED",
        titleBn: "বিক্রি সম্পন্ন হয়েছে",
        titleEn: "The sale is complete",
        bodyBn: l.title,
        bodyEn: l.title,
        listingId,
        proposalId: reservedId,
        url: "/proposals",
      }).catch(() => undefined);
    }
  }
  return updated;
}

/** Seller reactivates an Assumed Sold listing, within 7 days of it
 *  becoming assumed sold. After that it stays sold. */
export async function reactivateListing(listingId: string, sellerId: string) {
  const listing = await db.listing.findUnique({ where: { id: listingId } });
  if (!listing || (listing as { sellerId: string }).sellerId !== sellerId) {
    throw new Error("Listing not found or not yours");
  }
  if ((listing as { status: string }).status !== "ASSUMED_SOLD") {
    throw new Error("Only an assumed-sold listing can be reactivated");
  }
  const reservedUntil = (listing as { reservedUntil: Date | null }).reservedUntil;
  if (reservedUntil) {
    const deadline = new Date(
      reservedUntil.getTime() + REACTIVATE_DAYS * 24 * 60 * 60 * 1000,
    );
    if (new Date() > deadline) {
      throw new Error("The 7-day reactivation window has passed");
    }
  }
  return db.listing.update({
    where: { id: listingId },
    data: {
      status: "ACTIVE",
      reservedAt: null,
      reservedUntil: null,
      reservedProposalId: null,
      publishedAt: new Date(),
    },
  });
}

/** Cron job: reservations past 72h with no action become Assumed Sold.
 *  Never auto-reactivates. Returns how many were moved. */
export async function expireReservedListings(): Promise<number> {
  const now = new Date();
  const expired = await db.listing.findMany({
    where: { status: "RESERVED", reservedUntil: { lt: now } },
    select: { id: true, sellerId: true, title: true },
  });
  for (const item of expired as Array<{
    id: string;
    sellerId: string;
    title: string;
  }>) {
    await db.listing.update({
      where: { id: item.id },
      data: { status: "ASSUMED_SOLD", assumedSoldAt: now },
    });
    await notifyUser({
      userId: item.sellerId,
      type: "EXPIRED",
      titleBn: "রিজার্ভের সময় শেষ হয়েছে",
      titleEn: "The reservation time has ended",
      bodyBn: item.title,
      bodyEn: item.title,
      listingId: item.id,
      url: "/my-listings",
    }).catch(() => undefined);
  }
  return expired.length;
}

/** Full detail row: seller phone is included here on purpose, but the
 *  API route only reveals it to the accepted / reserved buyer. */
export async function getListingById(id: string) {
  return db.listing.findUnique({
    where: { id },
    include: {
      category: true,
      area: true,
      seller: {
        select: {
          id: true,
          name: true,
          firstName: true,
          image: true,
          phone: true,
          phoneVerifiedAt: true,
          confirmedDeals: true,
        },
      },
      images: { orderBy: { sortOrder: "asc" } },
      proposals: {
        include: {
          buyer: {
            select: {
              id: true,
              name: true,
              firstName: true,
              image: true,
              phone: true,
              phoneVerifiedAt: true,
              confirmedDeals: true,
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

/** Creates a listing in REVIEW. Trusted users (2+ confirmed deals)
 *  go live at once; everyone else waits for admin review. */
export async function createListing(input: CreateListingInput) {
  const category = await db.category.findUnique({
    where: { key: input.categoryKey },
  });
  if (!category) throw new Error("Unknown category");
  const { listingSlug } = await import("@/lib/shop");
  const slug = listingSlug(input.title);
  const seller = await db.user.findUnique({
    where: { id: input.sellerId },
    select: { confirmedDeals: true },
  });
  const trusted = (seller as { confirmedDeals: number } | null)?.confirmedDeals
    ? ((seller as { confirmedDeals: number }).confirmedDeals >= 2)
    : false;
  return db.listing.create({
    data: {
      slug,
      sellerId: input.sellerId,
      module: (input.module ?? "BOOKS") as never,
      gender: (input.gender ?? null) as never,
      swapWanted: input.swapWanted ?? null,
      bundleItems: input.bundleItems ?? null,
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
    include: { category: true, area: true },
  });
}

const MY_TABS = {
  active: ["ACTIVE"],
  reserved: ["RESERVED"],
  sold: ["SOLD"],
  review: ["REVIEW", "REJECTED"],
  assumed: ["ASSUMED_SOLD", "EXPIRED"],
} as const;

export type MyListingsTab = keyof typeof MY_TABS;

/** Paged my-listings with per-tab counts, for /api/my-listings. */
export async function getMyListingsPaged(
  sellerId: string,
  tab: MyListingsTab = "active",
  page = 1,
  perPage = 10,
) {
  const statuses = MY_TABS[tab];
  const where = { sellerId, status: { in: statuses as never } };
  const [items, total, counts] = await Promise.all([
    db.listing.findMany({
      where,
      include: {
        category: true,
        area: true,
        seller: { select: sellerSelect },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        proposals: {
          include: { buyer: { select: buyerSelect } },
          orderBy: { createdAt: "desc" },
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
        area: true,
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
