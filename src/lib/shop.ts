// HatBadal — shared shop DTOs (Phase 2).
// The shop pages are client components that fetch the API routes; the
// API routes map Prisma rows to these plain JSON shapes. Nothing here
// ever carries a seller's name, address or phone to the public feed:
// public listings show only the seller's first name, phone-verified
// status and confirmed-deal count. A seller's phone is revealed only
// to the accepted / reserved buyer of that listing, in the detail
// response (see GET /api/listings/[id]).

// NOTE: the generated Prisma client in this repo carries no model
// types (prisma generate cannot run in this VM), so rows are typed
// with these structural interfaces and cast at the call site, the
// same pattern the existing libs use.

import { effectiveFullName, firstTokenOf } from "@/lib/display-name";
import { isTrustedSeller } from "@/lib/trust";
import { listingTimeLabel } from "@/lib/listing-time";
import {
  locationPair,
  locationParts,
  type AreaChainNode,
} from "@/lib/location-display";

export type ListingStatusLower =
  | "review"
  | "active"
  | "reserved"
  | "sold"
  | "assumed_sold"
  | "expired"
  | "rejected"
  | "hidden";

export function statusLower(s: string): ListingStatusLower {
  return s.toLowerCase() as ListingStatusLower;
}

export interface ApiSeller {
  id: string;
  name: string | null;
  firstName: string | null;
  image: string | null;
  phoneVerified: boolean;
  confirmedDeals: number;
  /** Server-computed trusted rule (deals + phone + account age). */
  trusted: boolean;
}

export interface ApiListingCard {
  id: string;
  slug: string;
  title: string;
  author: string;
  categoryKey: string;
  categoryBn: string;
  categoryEn: string;
  condition: "NEW" | "GOOD" | "FAIR";
  price: number;
  originalPrice: number | null;
  areaBn: string;
  areaEn: string;
  /** Upazila (thana) the area belongs to, for card location. */
  upazilaBn: string | null;
  upazilaEn: string | null;
  /** District, shown on detail pages. */
  districtBn: string | null;
  districtEn: string | null;
  areaSlug: string;
  createdAt: string;
  coverUrl: string | null;
  status: ListingStatusLower;
  seller: ApiSeller;
  proposalCount: number;
  /** Phase 4: Listing.module enum value, e.g. "MESS_SEATS". */
  module: string;
  /** Mess seats only: "MALE" | "FEMALE" | null. */
  gender: string | null;
  /** Book swap only: the book the seller wants. */
  swapWanted: string | null;
  /** Mess-leaving bundle only: items in the bundle. */
  bundleItems: string[];
  /** Rejection reason. Owner/admin views only, never public cards. */
  reviewNote?: string | null;
  /** Times the seller fixed and resubmitted after rejection. */
  resubmitCount?: number;
  /** Signed-in viewer has favourited this listing. */
  isFavorite: boolean;
}

export interface ApiListingImage {
  url: string;
  source: string;
}

export interface ApiProposalMini {
  id: string;
  buyerId: string;
  buyerName: string | null;
  buyerFirstName: string | null;
  /** Buyer Google profile picture, null when none. Only sent to the
   *  listing seller, or to the buyer for their own proposal. */
  buyerImage: string | null;
  /** Seller decline note, only for the two parties. */
  declineReason: string | null;
  /** True when the seller blocked this buyer on this listing.
   *  Only meaningful in seller views. */
  buyerBlocked: boolean;
  buyerPhoneVerified: boolean;
  buyerDeals: number;
  offerPrice: number;
  meetupPoint: string;
  preferredTime: string;
  preferredTimeAt: string | null;
  note: string;
  /** Buyer contact, revealed to seller only after accept/reserve. */
  contact: string | null;
  /** Buyer account phone, seller only after accept/reserve. */
  buyerPhone: string | null;
  /** Seller accept note, buyer only after accept/reserve. */
  sellerNote: string | null;
  sellerShareContact: boolean;
  status: string;
  createdAt: string;
}

export interface ApiListingDetail extends ApiListingCard {
  description: string;
  edition: string | null;
  youtubeVideoId: string | null;
  viewCount: number;
  images: ApiListingImage[];
  reservedUntil: string | null;
  reservedProposalId: string | null;
  /** When the buyer may mark sold (accept time + admin delay).
   *  Null when there is no reservation. Seller has no lock. */
  buyerSoldUnlockAt: string | null;
  /** Who marked it sold. Only sent to the seller and admin viewers;
   *  null for everyone else and for older sales. */
  soldMarkedBy: "buyer" | "seller" | null;
  soldRevertDeadline: string | null;
  soldRevertExpired: boolean;
  /** The viewer is the seller. */
  isOwn: boolean;
  /** The viewer passed the admin review/listings permission gate. */
  isAdminViewer: boolean;
  /** The viewer may Accept/Deny this listing from the detail page. */
  canReview: boolean;
  /** The viewer may Hide/Reactivate/Delete from the detail page. */
  canManageListings: boolean;
  /** The viewer is the accepted / reserved buyer. */
  isReservedBuyer: boolean;
  /** Seller phone, only when isReservedBuyer. Never shown publicly. */
  sellerPhone: string | null;
  /** The viewer's latest proposal on this listing, if any. */
  myProposal: ApiProposalMini | null;
  /** How many proposals the viewer has sent on this listing. */
  myProposalCount: number;
  /** The seller blocked the viewer from this listing. */
  myBlocked: boolean;
  /** All proposals, only when isOwn. */
  proposals: ApiProposalMini[];
  similar: ApiListingCard[];
}

export interface ApiProposal {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPrice: number;
  listingCoverUrl: string | null;
  listingStatus: ListingStatusLower;
  listingSlug: string;
  listingModule: string;
  listingCategoryKey: string;
  listingAreaSlug: string;
  listingAreaBn: string;
  listingAreaEn: string;
  listingUpazilaBn: string | null;
  listingUpazilaEn: string | null;
  buyerId: string;
  buyerName: string | null;
  buyerImage: string | null;
  buyerPhoneVerified: boolean;
  buyerDeals: number;
  sellerId: string;
  sellerName: string | null;
  sellerImage: string | null;
  sellerPhoneVerified: boolean;
  sellerDeals: number;
  /** Seller phone, only when this proposal is ACCEPTED / RESERVED and
   *  the viewer is its buyer. */
  sellerPhone: string | null;
  /** Seller decline note, only for the two parties. */
  declineReason: string | null;
  /** True when the seller blocked this buyer on this listing.
   *  Only filled in the seller (received) view. */
  buyerBlocked: boolean;
  offerPrice: number;
  meetupPoint: string;
  preferredTime: string;
  preferredTimeAt: string | null;
  note: string;
  contact: string | null;
  buyerPhone: string | null;
  sellerNote: string | null;
  sellerShareContact: boolean;
  status: string;
  createdAt: string;
  reservedUntil: string | null;
  /** When the buyer may mark sold (accept time + admin delay). */
  buyerSoldUnlockAt: string | null;
}

export interface ApiNotification {
  id: string;
  type: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string | null;
  bodyEn: string | null;
  listingId: string | null;
  listingSlug: string | null;
  proposalId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface ApiUserPublic {
  id: string;
  name: string | null;
  firstName: string | null;
  image: string | null;
  phoneVerified: boolean;
  confirmedDeals: number;
  supporter: boolean;
  createdAt: string;
  areaBn: string | null;
  areaEn: string | null;
  upazilaBn: string | null;
  upazilaEn: string | null;
  districtBn: string | null;
  districtEn: string | null;
  activeListings: number;
  reservedListings: number;
  soldListings: number;
  totalListings: number;
}

export interface SellerRow {
  id: string;
  name: string | null;
  firstName: string | null;
  displayName?: string | null;
  createdAt?: Date | string | null;
  suspended?: boolean | null;
  image?: string | null;
  phone?: string | null;
  phoneVerifiedAt: Date | null;
  confirmedDeals: number;
}

export interface ListingRow {
  id: string;
  slug: string;
  title: string;
  author: string | null;
  condition: "NEW" | "GOOD" | "FAIR";
  price: number;
  originalPrice: number | null;
  status: string;
  createdAt: Date;
  module?: string;
  gender?: string | null;
  swapWanted?: string | null;
  bundleItems?: unknown;
}

export type ListingWithRelations = ListingRow & {
  category: { key: string; labelBn: string; labelEn: string };
  area: AreaChainNode & { slug: string };
  seller: SellerRow;
  images: { url: string }[];
  _count?: { proposals: number };
};

export interface ProposalRow {
  id: string;
  buyerId: string;
  declineReason?: string | null;
  offerPrice: number;
  meetupPoint: string;
  preferredTime: string;
  preferredTimeAt?: Date | string | null;
  note: string;
  contact: string | null;
  sellerNote?: string | null;
  sellerShareContact?: boolean;
  status: string;
  createdAt: Date;
}

export interface NotificationRow {
  id: string;
  type: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string | null;
  bodyEn: string | null;
  listingId: string | null;
  proposalId: string | null;
  isRead: boolean;
  createdAt: Date;
}

export function sellerPublic(s: SellerRow): ApiSeller {
  // Edited display name wins over the Google name on every card.
  const effective = effectiveFullName(s);
  return {
    id: s.id,
    name: effective,
    firstName: firstTokenOf(effective) ?? s.firstName,
    image: s.image ?? null,
    phoneVerified: Boolean(s.phoneVerifiedAt),
    confirmedDeals: s.confirmedDeals,
    trusted: isTrustedSeller(s),
  };
}

export function toListingCard(
  l: ListingWithRelations,
  isFavorite = false,
): ApiListingCard {
  const cover = l.images[0]?.url ?? null;
  return {
    id: l.id,
    slug: l.slug,
    title: l.title,
    author: l.author ?? "",
    categoryKey: l.category.key,
    categoryBn: l.category.labelBn,
    categoryEn: l.category.labelEn,
    condition: l.condition,
    price: l.price,
    originalPrice: l.originalPrice,
    areaBn: l.area.nameBn,
    areaEn: l.area.nameEn,
    upazilaBn: locationParts(l.area)?.upazilaBn ?? null,
    upazilaEn: locationParts(l.area)?.upazilaEn ?? null,
    districtBn: locationParts(l.area)?.districtBn ?? null,
    districtEn: locationParts(l.area)?.districtEn ?? null,
    areaSlug: l.area.slug,
    createdAt: l.createdAt.toISOString(),
    coverUrl: cover,
    status: statusLower(l.status),
    seller: sellerPublic(l.seller),
    proposalCount: l._count?.proposals ?? 0,
    module: l.module ?? "BOOKS",
    gender: l.gender ?? null,
    swapWanted: l.swapWanted ?? null,
    isFavorite,
    bundleItems: Array.isArray(l.bundleItems)
      ? (l.bundleItems as string[]).filter((v) => typeof v === "string")
      : [],
  };
}

export function toProposalMini(
  p: ProposalRow & { buyer: SellerRow },
  buyerBlocked = false,
  viewer: "seller" | "buyer" = "seller",
): ApiProposalMini {
  const accepted = p.status === "ACCEPTED" || p.status === "RESERVED";
  return {
    id: p.id,
    buyerId: p.buyerId,
    buyerName: effectiveFullName(p.buyer),
    buyerFirstName:
      firstTokenOf(effectiveFullName(p.buyer)) ?? p.buyer.firstName,
    buyerImage: p.buyer.image ?? null,
    declineReason: p.declineReason ?? null,
    buyerBlocked,
    buyerPhoneVerified: Boolean(p.buyer.phoneVerifiedAt),
    buyerDeals: p.buyer.confirmedDeals,
    offerPrice: p.offerPrice,
    meetupPoint: p.meetupPoint,
    preferredTime: p.preferredTime,
    preferredTimeAt:
      p.preferredTimeAt instanceof Date
        ? p.preferredTimeAt.toISOString()
        : typeof p.preferredTimeAt === "string"
          ? p.preferredTimeAt
          : null,
    note: p.note,
    contact: viewer === "buyer" || accepted ? p.contact : null,
    buyerPhone:
      viewer === "seller" && accepted ? (p.buyer.phone ?? null) : null,
    sellerNote:
      viewer === "seller" || accepted ? (p.sellerNote ?? null) : null,
    sellerShareContact: p.sellerShareContact !== false,
    status: p.status,
    createdAt: p.createdAt.toISOString(),
  };
}

export function toNotification(
  n: NotificationRow & { listing?: { slug: string } | null },
): ApiNotification {
  return {
    id: n.id,
    type: n.type,
    titleBn: n.titleBn,
    titleEn: n.titleEn,
    bodyBn: n.bodyBn,
    bodyEn: n.bodyEn,
    listingId: n.listingId,
    listingSlug: n.listing?.slug ?? null,
    proposalId: n.proposalId,
    isRead: n.isRead,
    createdAt: n.createdAt.toISOString(),
  };
}

/** Slug for a new listing: slugified title plus a short random suffix
 *  so two listings with the same title never collide. */
export function listingSlug(title: string): string {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9\u0980-\u09ff]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "book";
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base}-${suffix}`;
}

/** "২ ঘণ্টা আগে" / "2h ago" style relative time, computed client-side
 *  from the ISO date the API returns. */
export function relativeTime(iso: string, lang: "bn" | "en"): string {
  const then = new Date(iso).getTime();
  const diff = Math.max(0, Date.now() - then);
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  const bn = (n: number) =>
    String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
  const n = (v: number) => (lang === "bn" ? bn(v) : String(v));
  if (mins < 1) return lang === "bn" ? "এইমাত্র" : "Just now";
  if (mins < 60)
    return lang === "bn" ? `${n(mins)} মিনিট আগে` : `${n(mins)}m ago`;
  if (hours < 24)
    return lang === "bn" ? `${n(hours)} ঘণ্টা আগে` : `${n(hours)}h ago`;
  return lang === "bn" ? `${n(days)} দিন আগে` : `${n(days)}d ago`;
}

/** Hours left until a reservedUntil ISO date (72h window). */
export function hoursLeftUntil(iso: string | null): { h: number; m: number } {
  if (!iso) return { h: 0, m: 0 };
  const ms = Math.max(0, new Date(iso).getTime() - Date.now());
  const totalMins = Math.floor(ms / 60000);
  return { h: Math.floor(totalMins / 60), m: totalMins % 60 };
}

/** Map an API card to the design-system ListingCard shape. */
import type { L } from "@/components/ui/types";

export function cardToL(c: ApiListingCard): L {
  const status =
    c.status === "active"
      ? "active"
      : c.status === "reserved"
        ? "reserved"
        : c.status === "sold"
          ? "sold"
          : c.status === "review"
            ? "review"
            : "expired";
  let hash = 0;
  for (let i = 0; i < c.id.length; i++) hash = (hash * 31 + c.id.charCodeAt(i)) % 997;
  return {
    id: c.id,
    slug: c.slug,
    t: c.title,
    a: c.author,
    cat: [c.categoryBn, c.categoryEn],
    c:
      c.condition === "NEW"
        ? "new"
        : c.condition === "FAIR"
          ? "fair"
          : "good",
    p: c.price,
    o: c.originalPrice ?? undefined,
    area: locationPair({
      areaBn: c.areaBn,
      areaEn: c.areaEn,
      upazilaBn: c.upazilaBn ?? null,
      upazilaEn: c.upazilaEn ?? null,
      districtBn: c.districtBn ?? null,
      districtEn: c.districtEn ?? null,
    }),
    ago: [listingTimeLabel(c.createdAt, "bn") ?? "", listingTimeLabel(c.createdAt, "en") ?? ""],
    i: hash % 5,
    coverUrl: c.coverUrl,
    categoryKey: c.categoryKey,
    areaSlug: c.areaSlug,
    module: c.module?.toLowerCase(),
    fav: c.isFavorite,
    status,
  };
}
