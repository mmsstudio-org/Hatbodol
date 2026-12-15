// HatBodol — proposals.
// GET /api/proposals?box=sent|received&status=&page= — signed in.
// POST /api/proposals — buyer sends a proposal. Daily + active
// proposal limits apply (see src/lib/limits.ts).

import { guardJsonMutation } from "@/lib/request-guard";
import { locationParts, type AreaChainNode } from "@/lib/location-display";
import { auth } from "@/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { effectiveFullName } from "@/lib/display-name";
import db from "@/lib/db";
import {
  sendProposal,
  getProposalsPaged,
  type ProposalBox,
} from "@/lib/proposals";
import { getUserLimit, getActiveProposalsCount } from "@/lib/limits";
import { statusLower, type ApiProposal } from "@/lib/shop";
import {
  formatPreferredTimeLabel,
  validatePreferredTimeAt,
} from "@/lib/proposal-times";
import {
  MAX_MEETUP_POINT_LENGTH,
  MAX_PREFERRED_TIME_LENGTH,
} from "@/lib/proposal-rules";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function toApiProposal(
  row: Record<string, unknown>,
  viewerId: string,
  buyerSoldUnlockAtIso: (listing: Record<string, unknown>) => string | null,
): ApiProposal {
  const listing = row.listing as Record<string, unknown>;
  const blocks = (listing.listingBlocks as { buyerId: string }[]) ?? [];
  const viewerIsSeller = viewerId === String(listing.sellerId);
  const seller = listing.seller as Record<string, unknown>;
  const buyer = row.buyer as Record<string, unknown>;
  const images = listing.images as { url: string }[];
  const status = String(row.status);
  const accepted = status === "ACCEPTED" || status === "RESERVED";
  const viewerIsBuyer = viewerId === String(row.buyerId);
  const sellerShareContact = row.sellerShareContact !== false;
  const revealed = viewerIsBuyer && accepted && sellerShareContact;
  return {
    id: String(row.id),
    listingId: String(row.listingId),
    listingTitle: String(listing.title),
    listingPrice: Number(listing.price),
    listingCoverUrl: images[0]?.url ?? null,
    listingStatus: statusLower(String(listing.status)),
    listingSlug: String(listing.slug),
    listingModule: String(listing.module ?? "BOOKS").toLowerCase(),
    listingCategoryKey: String(
      (listing.category as Record<string, unknown> | undefined)?.key ?? "unknown",
    ),
    listingAreaSlug: String(
      (listing.area as Record<string, unknown> | undefined)?.slug ?? "unknown",
    ),
    listingAreaBn: String(
      (listing.area as Record<string, unknown> | undefined)?.nameBn ?? "",
    ),
    listingAreaEn: String(
      (listing.area as Record<string, unknown> | undefined)?.nameEn ?? "",
    ),
    listingUpazilaBn:
      locationParts(listing.area as AreaChainNode | undefined)?.upazilaBn ??
      null,
    listingUpazilaEn:
      locationParts(listing.area as AreaChainNode | undefined)?.upazilaEn ??
      null,
    buyerId: String(row.buyerId),
    buyerName: effectiveFullName(buyer as never),
    buyerImage: (buyer.image as string | null) ?? null,
    buyerPhoneVerified: Boolean(buyer.phoneVerifiedAt),
    buyerDeals: Number(buyer.confirmedDeals ?? 0),
    sellerId: String(listing.sellerId),
    sellerName: effectiveFullName(seller as never),
    sellerImage: (seller.image as string | null) ?? null,
    sellerPhoneVerified: Boolean(seller.phoneVerifiedAt),
    sellerDeals: Number(seller.confirmedDeals ?? 0),
    sellerPhone: revealed ? ((seller.phone as string | null) ?? null) : null,
    declineReason: (row.declineReason as string | null) ?? null,
    // Block state is seller-only information in this view.
    buyerBlocked:
      viewerIsSeller && blocks.some((b) => b.buyerId === String(row.buyerId)),
    offerPrice: Number(row.offerPrice),
    meetupPoint: String(row.meetupPoint),
    preferredTime: String(row.preferredTime),
    preferredTimeAt:
      row.preferredTimeAt instanceof Date
        ? row.preferredTimeAt.toISOString()
        : typeof row.preferredTimeAt === "string"
          ? row.preferredTimeAt
          : null,
    note: String(row.note),
    contact:
      viewerIsBuyer || (viewerIsSeller && accepted)
        ? ((row.contact as string | null) ?? null)
        : null,
    buyerPhone:
      viewerIsSeller && accepted
        ? ((buyer.phone as string | null) ?? null)
        : null,
    sellerNote:
      viewerIsSeller || (viewerIsBuyer && accepted)
        ? ((row.sellerNote as string | null) ?? null)
        : null,
    sellerShareContact,
    status,
    createdAt: (row.createdAt as Date).toISOString(),
    reservedUntil:
      listing.reservedUntil instanceof Date
        ? listing.reservedUntil.toISOString()
        : null,
    buyerSoldUnlockAt: buyerSoldUnlockAtIso(listing),
  };
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return err("Unauthorized", 401);
  const sp = new URL(request.url).searchParams;
  const box: ProposalBox =
    sp.get("box") === "received" ? "received" : "sent";
  const rawStatus = sp.get("status") ?? undefined;
  // "past" is a UI tab, not a ProposalStatus: it groups every
  // finished state. Passing it through raw made Prisma reject
  // the enum value and the Past tab showed a load error.
  const status =
    rawStatus === "past"
      ? ["DONE", "DECLINED", "RELEASED", "PAST"]
      : rawStatus &&
          ["PENDING", "ACCEPTED", "RESERVED", "DECLINED", "RELEASED", "DONE", "PAST"].includes(rawStatus)
        ? rawStatus
        : undefined;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const userId = session.user.id;
  const result = await getProposalsPaged(
    userId,
    box,
    status,
    page,
    10,
  );
  const { getBuyerSoldDelayHours } = await import("@/lib/site-settings");
  const { buyerSoldUnlockAt } = await import("@/lib/sold-mark");
  const delayHours = await getBuyerSoldDelayHours();
  return Response.json({
    items: (result.items as Record<string, unknown>[]).map((r) =>
      toApiProposal(r, userId, (listing) => {
        const unlock = buyerSoldUnlockAt(
          listing.reservedAt instanceof Date
            ? listing.reservedAt.toISOString()
            : null,
          delayHours,
        );
        return unlock ? unlock.toISOString() : null;
      }),
    ),
    total: result.total,
    page: result.page,
    perPage: result.perPage,
    totalPages: result.totalPages,
  });
}

export async function POST(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) return err("Unauthorized", 401);
  const userId = session.user.id;
  const limited = await enforceRateLimit({
    bucket: "proposal_create",
    request,
    userId,
    userLimitKey: "rate_limit_proposal_user_per_hour",
    ipLimitKey: "rate_limit_proposal_ip_per_hour",
    failClosed: true,
  });
  if (limited) return limited;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const listingId =
    typeof body.listingId === "string" ? body.listingId : "";
  const offerPrice = Number(body.offerPrice);
  const meetupPoint =
    typeof body.meetupPoint === "string" ? body.meetupPoint.trim() : "";
  const preferredTime =
    typeof body.preferredTime === "string" ? body.preferredTime.trim() : "";
  const preferredTimeAtRaw =
    typeof body.preferredTimeAt === "string" && body.preferredTimeAt.trim()
      ? body.preferredTimeAt.trim()
      : null;
  const preferredTimeLang = body.preferredTimeLang === "bn" ? "bn" : "en";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const contact =
    typeof body.contact === "string" && body.contact.trim()
      ? body.contact.trim()
      : undefined;
  const riskUnderstood = body.riskUnderstood === true;

  if (!listingId) return err("Listing is required", 400);
  if (!Number.isFinite(offerPrice) || offerPrice < 0) {
    return err("Offer price is required", 400);
  }
  if (!Number.isInteger(offerPrice)) {
    return err("Offer must be a whole number of taka", 400);
  }
  // Offers are capped at 10x the listing price, and never above 1 crore.
  // A 0 offer is a "request", allowed only on free (giveaway)
  // listings whose price is 0. Every paid listing needs an offer.
  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: { price: true },
  });
  const listingPrice = (listing as { price: number } | null)?.price;
  if (offerPrice === 0 && listingPrice !== 0) {
    return err("Offer price is required", 400);
  }
  if (listingPrice !== undefined) {
    const maxOffer = Math.min(listingPrice * 10, 10_000_000);
    if (offerPrice > maxOffer) {
      return err(
        `Offer must be a whole number between 0 and ${maxOffer.toLocaleString("en-US")}.`,
        400,
      );
    }
  }
  if (!meetupPoint) return err("Meetup point is required", 400);
  if (meetupPoint.length > MAX_MEETUP_POINT_LENGTH) {
    return err(
      `Meetup point is too long (max ${MAX_MEETUP_POINT_LENGTH} characters)`,
      400,
    );
  }
  let preferredTimeAt: Date | null = null;
  let storedPreferredTime = preferredTime;
  if (preferredTimeAtRaw) {
    const parsed = new Date(preferredTimeAtRaw);
    if (Number.isNaN(parsed.getTime())) {
      return err("Preferred time is invalid", 400);
    }
    const rangeError = validatePreferredTimeAt(parsed);
    if (rangeError === "past") {
      return err("Preferred time cannot be in the past", 400);
    }
    if (rangeError === "too_far") {
      return err("Preferred time must be within one month", 400);
    }
    preferredTimeAt = parsed;
    // The label is derived server-side from the actual moment, so
    // a tampered label can never disagree with preferredTimeAt.
    storedPreferredTime = formatPreferredTimeLabel(
      parsed,
      preferredTimeLang,
    );
  }
  if (!storedPreferredTime) return err("Preferred time is required", 400);
  if (storedPreferredTime.length > MAX_PREFERRED_TIME_LENGTH) {
    return err(
      `Preferred time is too long (max ${MAX_PREFERRED_TIME_LENGTH} characters)`,
      400,
    );
  }
  if (!note || note.length > 500) return err("Note is required", 400);
  if (!riskUnderstood) return err("Please confirm you understand the risks", 400);

  const dailyLimit = (await getUserLimit(userId, "daily_proposals")) ?? 10;
  const today = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const sentToday = await db.proposal.count({
    where: { buyerId: userId, createdAt: { gte: today } },
  });
  if (sentToday >= dailyLimit) {
    return err("Daily proposal limit reached", 429);
  }
  const activeLimit = (await getUserLimit(userId, "active_proposals")) ?? 10;
  const active = await getActiveProposalsCount(userId);
  if (active >= activeLimit) {
    return err("Too many active proposals", 429);
  }

  try {
    const created = await sendProposal({
      listingId,
      buyerId: userId,
      offerPrice,
      meetupPoint,
      preferredTime: storedPreferredTime,
      preferredTimeAt,
      note,
      contact,
      riskUnderstood,
    });
    return Response.json(
      { ok: true, id: (created as { id: string }).id },
      { status: 201 },
    );
  } catch (e) {
    const code = (e as Error & { code?: string }).code;
    return Response.json(
      {
        error: (e as Error).message || "Could not send proposal",
        ...(code ? { code } : {}),
      },
      { status: code === "suspended" ? 403 : code ? 409 : 400 },
    );
  }
}
