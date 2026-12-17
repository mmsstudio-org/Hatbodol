// HatBadal — listing detail.
// GET /api/listings/[id] — id or slug. Public for ACTIVE listings; the
// seller, the accepted/reserved buyer, and an admin with the review
// or listings permission can also see non-public listings. Everyone
// else gets the same 404 as a missing listing. Seller phone is
// revealed only to the accepted/reserved buyer and that authorized
// admin viewer. Proposals are included only for the seller. Reading
// search params keeps the route dynamic.

import { auth } from "@/auth";
import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import {
  getListingById,
  getPublicListings,
  bumpViewCount,
  soldRevertDeadline,
} from "@/lib/listings";
import {
  statusLower,
  toListingCard,
  toProposalMini,
  type ApiListingDetail,
} from "@/lib/shop";
import { favoriteIdSet } from "@/lib/favorites";
import {
  getBuyerSoldDelayHours,
  getSoldRevertWindowDays,
} from "@/lib/site-settings";
import { buyerSoldUnlockAt } from "@/lib/sold-mark";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  void new URL(request.url).searchParams.get("all");
  const { id } = await props.params;
  const session = await auth();
  const viewerId = session?.user?.id ?? null;

  let row = await getListingById(id);
  if (!row) {
    const bySlug = await db.listing.findUnique({ where: { slug: id } });
    if (bySlug) row = await getListingById((bySlug as { id: string }).id);
  }
  if (!row) return err("Listing not found", 404);
  const l = row as unknown as {
    id: string;
    status: string;
    sellerId: string;
    seller: {
      id: string;
      name: string | null;
      firstName: string | null;
      phone: string | null;
      phoneVerifiedAt: Date | null;
      confirmedDeals: number;
    };
    reservedProposalId: string | null;
    reservedAt: Date | null;
    reservedUntil: Date | null;
    soldMarkedById: string | null;
    soldAt: Date | null;
    images: { url: string; source: string }[];
    proposals: never[];
    listingBlocks?: { buyerId: string }[];
    description: string;
    edition: string | null;
    youtubeVideoId: string | null;
    viewCount: number;
    reviewNote: string | null;
    resubmitCount: number;
  };

  const isOwn = viewerId === l.sellerId;
  const isReservedBuyer = Boolean(
    viewerId &&
      l.reservedProposalId &&
      l.proposals.some(
        (p) =>
          (p as { id: string; buyerId: string; status: string }).id ===
            l.reservedProposalId &&
          (p as { buyerId: string }).buyerId === viewerId,
      ),
  );
  const isAcceptedBuyer = Boolean(
    viewerId &&
      l.proposals.some(
        (p) =>
          (p as { buyerId: string; status: string }).buyerId === viewerId &&
          ((p as { status: string }).status === "ACCEPTED" ||
            (p as { status: string }).status === "RESERVED"),
      ),
  );
  // Telegram View Product opens this same detail page while the
  // listing is still REVIEW. Authorized admins therefore need the
  // detail API too, gated exactly like the admin panel (relevant
  // permission plus mandatory TOTP setup). A seller who is also an
  // admin still does not get the review action bar on their own post.
  let isAdminViewer = false;
  let canReview = false;
  let canManageListings = false;
  if (viewerId) {
    const gate = await adminSession({
      permission: ["admin.review", "admin.listings"],
    });
    if (gate.ok) {
      isAdminViewer = true;
      canReview =
        !isOwn && gate.session.permissions.includes("admin.review");
      canManageListings =
        !isOwn && gate.session.permissions.includes("admin.listings");
    }
  }
  if (
    l.status !== "ACTIVE" &&
    !isOwn &&
    !isReservedBuyer &&
    !isAcceptedBuyer &&
    !isAdminViewer
  ) {
    return err("Listing not found", 404);
  }

  const favIds = await favoriteIdSet(viewerId, [l.id]);
  const reservedProposal = l.reservedProposalId
    ? (l.proposals as never[]).find(
        (p) => (p as { id: string }).id === l.reservedProposalId,
      )
    : null;
  const reservedBuyerId = reservedProposal
    ? (reservedProposal as { buyerId: string }).buyerId
    : null;
  const delayHours = await getBuyerSoldDelayHours();
  const unlockAt = buyerSoldUnlockAt(
    l.reservedAt ? l.reservedAt.toISOString() : null,
    delayHours,
  );
  const revertDeadline =
    isOwn || isAdminViewer
      ? soldRevertDeadline(l.soldAt, await getSoldRevertWindowDays())
      : null;
  const card = toListingCard(row as never, favIds.has(l.id));
  // Proposals come newest first, so the first match is the
  // viewer's latest. A declined latest proposal does not bar a
  // fresh one; the client checks status, count and block state.
  const myProposals = viewerId
    ? (l.proposals as never[]).filter(
        (p) => (p as { buyerId: string }).buyerId === viewerId,
      )
    : [];
  const myProposal = myProposals[0] ?? null;
  const blockedBuyerIds = new Set(
    (l.listingBlocks ?? []).map((b) => b.buyerId),
  );

  const similar =
    l.status === "ACTIVE"
      ? await getPublicListings(
          { categoryKey: card.categoryKey, module: card.module },
          1,
          5,
        )
      : { items: [] };
  const similarFavIds = await favoriteIdSet(
    viewerId,
    (similar.items as never[]).map((s) => (s as { id: string }).id),
  );
  const detail: ApiListingDetail = {
    ...card,
    reviewNote: isOwn || isAdminViewer ? l.reviewNote : null,
    resubmitCount: l.resubmitCount,
    description: l.description,
    edition: l.edition,
    youtubeVideoId: l.youtubeVideoId,
    viewCount: l.viewCount,
    images: l.images.map((i) => ({ url: i.url, source: i.source })),
    reservedUntil: l.reservedUntil ? l.reservedUntil.toISOString() : null,
    reservedProposalId: l.reservedProposalId,
    buyerSoldUnlockAt: unlockAt ? unlockAt.toISOString() : null,
    soldRevertDeadline: revertDeadline ? revertDeadline.toISOString() : null,
    soldRevertExpired: Boolean(
      revertDeadline && Date.now() > revertDeadline.getTime(),
    ),
    soldMarkedBy:
      isOwn || isAdminViewer
        ? l.soldMarkedById && reservedBuyerId && l.soldMarkedById === reservedBuyerId
          ? "buyer"
          : l.soldMarkedById === l.sellerId
            ? "seller"
            : null
        : null,
    isOwn,
    isAdminViewer,
    canReview,
    canManageListings,
    isReservedBuyer: isReservedBuyer || isAcceptedBuyer,
    sellerPhone:
      isAdminViewer ||
      ((isReservedBuyer || isAcceptedBuyer) &&
        (myProposal as { sellerShareContact?: boolean } | null)
          ?.sellerShareContact !== false)
        ? (l.seller.phone ?? null)
        : null,
    myProposal: myProposal
      ? toProposalMini(myProposal as never, false, "buyer")
      : null,
    myProposalCount: myProposals.length,
    myBlocked: viewerId ? blockedBuyerIds.has(viewerId) : false,
    proposals: isOwn
      ? (l.proposals as never[]).map((p) =>
          toProposalMini(
            p as never,
            blockedBuyerIds.has((p as { buyerId: string }).buyerId),
          ),
        )
      : [],
    similar: (similar.items as never[])
      .map((s) => toListingCard(s as never, similarFavIds.has((s as { id: string }).id)))
      .filter((s) => s.id !== l.id)
      .slice(0, 4),
  };

  if (l.status === "ACTIVE" && !isOwn && !isAdminViewer) {
    void bumpViewCount(l.id);
  }
  return Response.json({ listing: detail, status: statusLower(l.status) });
}
