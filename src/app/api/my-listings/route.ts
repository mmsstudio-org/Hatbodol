// HatBodol — my listings, paged by tab.
// GET /api/my-listings?tab=active|reserved|sold|review|assumed&page=

import { auth } from "@/auth";
import {
  getMyListingsPaged,
  soldRevertDeadline,
  type MyListingsTab,
} from "@/lib/listings";
import { getSoldRevertWindowDays } from "@/lib/site-settings";
import { toListingCard, toProposalMini } from "@/lib/shop";
import { favoriteIdSet } from "@/lib/favorites";
import { parseSort } from "@/lib/listing-sort";

const TABS: MyListingsTab[] = ["active", "reserved", "sold", "review", "assumed"];

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sp = new URL(request.url).searchParams;
  const tabRaw = sp.get("tab") ?? "active";
  const tab: MyListingsTab = (TABS as string[]).includes(tabRaw)
    ? (tabRaw as MyListingsTab)
    : "active";
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const result = await getMyListingsPaged(session.user.id, tab, page, 10, parseSort(sp.get("sort")));
  const revertWindowDays = await getSoldRevertWindowDays();
  const favIds = await favoriteIdSet(
    session.user.id,
    (result.items as never[]).map((l) => (l as { id: string }).id),
  );
  return Response.json({
    items: (result.items as never[]).map((l) => {
      const row = l as {
        proposals: never[];
        listingBlocks?: { buyerId: string }[];
        reservedProposalId: string | null;
        reservedUntil: Date | null;
        soldMarkedById: string | null;
        soldAt: Date | null;
        reviewNote: string | null;
        resubmitCount: number;
      };
      const blockedBuyerIds = new Set(
        (row.listingBlocks ?? []).map((b) => b.buyerId),
      );
      const mini = (p: never) =>
        toProposalMini(
          p,
          blockedBuyerIds.has((p as { buyerId: string }).buyerId),
        );
      const reservedProposal = row.reservedProposalId
        ? row.proposals.find(
            (p) => (p as { id: string }).id === row.reservedProposalId,
          )
        : null;
      return {
        ...toListingCard(l as never, favIds.has((l as { id: string }).id)),
        reviewNote: row.reviewNote,
        resubmitCount: row.resubmitCount,
        reservedUntil: row.reservedUntil
          ? row.reservedUntil.toISOString()
          : null,
        reservedProposal: reservedProposal
          ? mini(reservedProposal as never)
          : null,
        proposals: row.proposals.map((p) => mini(p as never)),
        // Sold tab: who marked it sold, and whether that buyer is
        // currently blocked (so the seller can unblock from here).
        soldMarkedByBuyer: Boolean(
          reservedProposal &&
            row.soldMarkedById ===
              (reservedProposal as { buyerId: string }).buyerId,
        ),
        soldRevertDeadline: (() => {
          const d = soldRevertDeadline(row.soldAt, revertWindowDays);
          return d ? d.toISOString() : null;
        })(),
        soldRevertExpired: (() => {
          const d = soldRevertDeadline(row.soldAt, revertWindowDays);
          return Boolean(d && Date.now() > d.getTime());
        })(),
        reservedBuyerBlocked: Boolean(
          reservedProposal &&
            blockedBuyerIds.has(
              (reservedProposal as { buyerId: string }).buyerId,
            ),
        ),
      };
    }),
    total: result.total,
    page: result.page,
    perPage: result.perPage,
    totalPages: result.totalPages,
    counts: result.counts,
  });
}
