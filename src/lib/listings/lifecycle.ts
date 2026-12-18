// HatBadal — listing lifecycle: reserve, release, sold, close,
// revert, reactivate, expire.
// Split out of src/lib/listings.ts; behaviour unchanged.

import db from "@/lib/db";
import { notifyUser } from "@/lib/push";
import {
  getBuyerSoldDelayHours,
  getSoldRevertWindowDays,
} from "@/lib/site-settings";
import { formatSoldWait } from "@/lib/sold-mark";
import { REACTIVATE_DAYS, RESERVE_HOURS } from "./shared";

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

/** Thrown when the buyer tries to mark sold before the admin-set
 *  delay after accept/reserve has passed. The route maps this to
 *  403 with the unlock time, so the rule holds even if a client
 *  skips the disabled button. */
export class SoldMarkTooEarlyError extends Error {
  unlockAt: Date;
  delayHours: number;
  constructor(unlockAt: Date, delayHours: number) {
    const waitMs = unlockAt.getTime() - Date.now();
    super(
      `ক্রেতা এখনো বিক্রি সম্পন্ন করতে পারবেন না। আরও ${formatSoldWait(waitMs, "bn")} অপেক্ষা করুন। / You cannot mark this sold yet. Please wait ${formatSoldWait(waitMs, "en")} more.`,
    );
    this.unlockAt = unlockAt;
    this.delayHours = delayHours;
  }
}

export async function markListingSold(listingId: string, userId: string) {
  const listing = await db.listing.findUnique({ where: { id: listingId } });
  if (!listing) throw new Error("Listing not found");
  const l = listing as {
    sellerId: string;
    status: string;
    reservedProposalId: string | null;
    reservedAt: Date | null;
    reservedUntil: Date | null;
    title: string;
  };
  if (l.status === "SOLD") throw new Error("This listing is already sold");
  const isSeller = l.sellerId === userId;
  const proposal = l.reservedProposalId
    ? await db.proposal.findUnique({ where: { id: l.reservedProposalId } })
    : null;
  const buyerId =
    (proposal as { buyerId: string } | null)?.buyerId ?? null;
  const isReservedBuyer = buyerId !== null && buyerId === userId;
  if (!isSeller && !isReservedBuyer) {
    throw new Error("Only the seller or the reserved buyer can mark it sold");
  }
  // Buyer lock: the buyer cannot close the deal until the admin-set
  // delay after accept/reserve has passed. This stops a buyer from
  // marking a deal sold before any meetup could have happened. The
  // seller is never locked.
  if (isReservedBuyer && !isSeller) {
    const delayHours = await getBuyerSoldDelayHours();
    if (delayHours > 0) {
      const p = proposal as {
        reservedAt: Date | null;
        acceptedAt: Date | null;
      } | null;
      const acceptedAt =
        l.reservedAt ??
        p?.reservedAt ??
        p?.acceptedAt ??
        (l.reservedUntil
          ? new Date(l.reservedUntil.getTime() - RESERVE_HOURS * 60 * 60 * 1000)
          : null);
      if (acceptedAt) {
        const unlockAt = new Date(
          acceptedAt.getTime() + delayHours * 60 * 60 * 1000,
        );
        if (Date.now() < unlockAt.getTime()) {
          throw new SoldMarkTooEarlyError(unlockAt, delayHours);
        }
      }
    }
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
      data: { status: "SOLD", soldAt: new Date(), soldMarkedById: userId },
    });
    if (reservedId) {
      const prop = await tx.proposal.findUnique({ where: { id: reservedId } });
      if (prop && (prop as { status: string }).status !== "DONE") {
        await tx.proposal.update({
          where: { id: reservedId },
          data: { status: "DONE", completedAt: new Date() },
        });
        await tx.user.update({
          where: { id: l.sellerId },
          data: { confirmedDeals: { increment: 1 } },
        });
        await tx.user.update({
          where: { id: (prop as { buyerId: string }).buyerId },
          data: { confirmedDeals: { increment: 1 } },
        });
      }
    }
    await tx.auditLog.create({
      data: {
        actorId: userId,
        action: "listing.sold_mark",
        entityType: "Listing",
        entityId: listingId,
        details: {
          markedBy: isSeller ? "seller" : "buyer",
          buyerId,
          proposalId: reservedId,
        },
      },
    });
    return updated;
  });
  // Tell the other party the deal completed (in-app + push). When
  // the buyer marked it, the seller hears that clearly, because
  // that is the case they may want to revert.
  if (reservedId) {
    const notifyTarget = isSeller ? buyerId : l.sellerId;
    if (notifyTarget) {
      await notifyUser({
        userId: notifyTarget,
        type: "RESERVED",
        titleBn: isSeller
          ? "বিক্রি সম্পন্ন হয়েছে"
          : "ক্রেতা বিক্রি সম্পন্ন চিহ্নিত করেছেন",
        titleEn: isSeller
          ? "The sale is complete"
          : "The buyer marked this sale complete",
        bodyBn: l.title,
        bodyEn: l.title,
        listingId,
        proposalId: reservedId,
        url: isSeller ? "/proposals" : "/my-listings",
      }).catch(() => undefined);
    }
  }
  return updated;
}

export class SoldRevertWindowError extends Error {
  code = "sold_revert_window_expired";
  deadline: string;
  constructor(deadline: Date) {
    super(
      "The time to revert this sale has passed. A sold listing can only be reverted within the admin-set window after it was marked sold.",
    );
    this.deadline = deadline.toISOString();
  }
}

/** Deadline for reverting a sale, or null when there is no limit
 *  (window 0, or no soldAt recorded on an old row). */
export function soldRevertDeadline(
  soldAt: Date | string | null,
  windowDays: number,
): Date | null {
  if (!soldAt || windowDays <= 0) return null;
  const start = soldAt instanceof Date ? soldAt : new Date(soldAt);
  if (Number.isNaN(start.getTime())) return null;
  return new Date(start.getTime() + windowDays * 24 * 60 * 60 * 1000);
}

/** Seller or admin reverts a SOLD listing back to ACTIVE. The deal
 *  proposal is not restored (it becomes RELEASED, confirmed-deal
 *  counts are taken back) and the reserved buyer is cleared, so the
 *  listing reopens for fresh proposals. When the buyer was the one
 *  who marked it sold, that buyer is blocked on this listing by
 *  default (blockBuyer, switch in the dialog, default ON); the
 *  seller or an admin can unblock later. A seller-marked sale never
 *  blocks anyone. */
export async function revertSoldListing(
  listingId: string,
  actorId: string,
  options: { reason?: unknown; blockBuyer?: boolean; isAdmin?: boolean } = {},
) {
  const listing = await db.listing.findUnique({ where: { id: listingId } });
  if (!listing) throw new Error("Listing not found");
  const l = listing as {
    sellerId: string;
    status: string;
    reservedProposalId: string | null;
    soldMarkedById: string | null;
    soldAt: Date | null;
    title: string;
  };
  const isSeller = l.sellerId === actorId;
  if (!isSeller && !options.isAdmin) {
    throw new Error("Only the seller or an admin can revert a sold listing");
  }
  if (l.status !== "SOLD") {
    throw new Error("Only a sold listing can be reverted");
  }
  // Revert window (default 72 hours): after it, sold images may
  // already be cleaned up, so reopening would leave no photos.
  const revertDeadline = soldRevertDeadline(
    l.soldAt,
    await getSoldRevertWindowDays(),
  );
  if (revertDeadline && Date.now() > revertDeadline.getTime()) {
    throw new SoldRevertWindowError(revertDeadline);
  }
  const reason =
    typeof options.reason === "string" && options.reason.trim()
      ? options.reason.trim().slice(0, 300)
      : null;
  const proposal = l.reservedProposalId
    ? await db.proposal.findUnique({ where: { id: l.reservedProposalId } })
    : null;
  const buyerId = (proposal as { buyerId: string } | null)?.buyerId ?? null;
  const buyerMarkedSold =
    buyerId !== null && l.soldMarkedById === buyerId;
  const blockBuyer = buyerMarkedSold && options.blockBuyer !== false;
  const wasDone =
    (proposal as { status: string } | null)?.status === "DONE";

  const updated = await db.$transaction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (tx: any) => {
      const updated = await tx.listing.update({
        where: { id: listingId },
        data: {
          status: "ACTIVE",
          soldAt: null,
          soldMarkedById: null,
          reservedAt: null,
          reservedUntil: null,
          reservedProposalId: null,
          publishedAt: new Date(),
        },
      });
      if (l.reservedProposalId && proposal) {
        await tx.proposal.update({
          where: { id: l.reservedProposalId },
          data: { status: "RELEASED", completedAt: null },
        });
        if (wasDone && buyerId) {
          // Take back the confirmed deal both sides gained.
          await tx.user.updateMany({
            where: { id: l.sellerId, confirmedDeals: { gt: 0 } },
            data: { confirmedDeals: { decrement: 1 } },
          });
          await tx.user.updateMany({
            where: { id: buyerId, confirmedDeals: { gt: 0 } },
            data: { confirmedDeals: { decrement: 1 } },
          });
        }
      }
      if (blockBuyer && buyerId) {
        await tx.listingBlock.upsert({
          where: {
            listingId_buyerId: { listingId, buyerId },
          },
          // sellerId stays the listing seller even for an admin
          // revert, so the seller's own unblock UI keeps working.
          update: { sellerId: l.sellerId },
          create: { listingId, buyerId, sellerId: l.sellerId },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId,
          action: "listing.sold_revert",
          entityType: "Listing",
          entityId: listingId,
          details: {
            revertedBy: isSeller ? "seller" : "admin",
            markedBy: buyerMarkedSold
              ? "buyer"
              : l.soldMarkedById === l.sellerId
                ? "seller"
                : "unknown",
            buyerId,
            blocked: blockBuyer,
            reason,
          },
        },
      });
      if (blockBuyer && buyerId) {
        await tx.auditLog.create({
          data: {
            actorId,
            action: "listing_block.create",
            entityType: "Listing",
            entityId: listingId,
            details: { buyerId, source: "sold_revert" },
          },
        });
      }
      return updated;
    },
  );

  // Buyer hears about the revert (and the block, when it applies).
  if (buyerId && buyerId !== actorId) {
    await notifyUser({
      userId: buyerId,
      type: "REPORT_UPDATE",
      titleBn: blockBuyer
        ? "লিস্টিংটি আবার Active হয়েছে, আপনি এই লিস্টিংয়ে ব্লক হয়েছেন"
        : "লিস্টিংটি আবার Active হয়েছে",
      titleEn: blockBuyer
        ? "The listing is active again and you are blocked from it"
        : "The listing is active again",
      bodyBn: reason ? `${l.title}। কারণ: ${reason}` : l.title,
      bodyEn: reason ? `${l.title}. Reason: ${reason}` : l.title,
      listingId,
      proposalId: l.reservedProposalId,
      url: "/proposals",
    }).catch(() => undefined);
  }
  // Seller hears when an admin reverted their sold listing.
  if (!isSeller) {
    await notifyUser({
      userId: l.sellerId,
      type: "REPORT_UPDATE",
      titleBn: "অ্যাডমিন বিক্রি ফিরিয়ে লিস্টিং Active করেছেন",
      titleEn: "An admin reverted the sale and reactivated your listing",
      bodyBn: reason ? `${l.title}। কারণ: ${reason}` : l.title,
      bodyEn: reason ? `${l.title}. Reason: ${reason}` : l.title,
      listingId,
      url: "/my-listings",
    }).catch(() => undefined);
  }
  return { listing: updated, blocked: blockBuyer, buyerId };
}


/** Seller closes an ACTIVE listing (e.g. sold outside HatBadal).
 *  Goes to HIDDEN, pending proposals are declined and buyers
 *  notified. No sold/deal count: it was not a platform deal. */
export async function closeListing(listingId: string, sellerId: string) {
  const listing = await db.listing.findUnique({ where: { id: listingId } });
  if (!listing || (listing as { sellerId: string }).sellerId !== sellerId) {
    throw new Error("Listing not found or not yours");
  }
  const l = listing as { status: string; title: string };
  if (l.status !== "ACTIVE") {
    throw new Error("Only an active listing can be closed");
  }
  const pending = (await db.proposal.findMany({
    where: { listingId, status: "PENDING" },
    select: { id: true, buyerId: true },
  })) as Array<{ id: string; buyerId: string }>;
  const updated = await db.$transaction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (tx: any) => {
      const updated = await tx.listing.update({
        where: { id: listingId },
        data: { status: "HIDDEN" },
      });
      if (pending.length) {
        await tx.proposal.updateMany({
          where: { listingId, status: "PENDING" },
          data: {
            status: "DECLINED",
            declineReason: "বিক্রেতা লিস্টিংটি সরিয়ে ফেলেছেন / The seller closed this listing",
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: sellerId,
          action: "listing.close",
          entityType: "Listing",
          entityId: listingId,
          details: { declinedProposals: pending.length },
        },
      });
      return updated;
    },
  );
  for (const prop of pending) {
    await notifyUser({
      userId: prop.buyerId,
      type: "REPORT_UPDATE",
      titleBn: "লিস্টিংটি সরিয়ে ফেলা হয়েছে",
      titleEn: "The listing was closed",
      bodyBn: l.title,
      bodyEn: l.title,
      listingId,
      proposalId: prop.id,
      url: "/proposals",
    }).catch(() => undefined);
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
  const status = (listing as { status: string }).status;
  if (status === "HIDDEN") {
    // Only a listing the seller closed themselves can come back;
    // an admin-hidden listing stays hidden. The latest close/hide
    // audit entry decides.
    if ((listing as { hiddenByAccountDeletion?: boolean }).hiddenByAccountDeletion) {
      throw new Error("This listing cannot be reactivated");
    }
    const last = await db.auditLog.findFirst({
      where: {
        entityType: "Listing",
        entityId: listingId,
        action: { in: ["listing.close", "listing.hide"] },
      },
      orderBy: { createdAt: "desc" },
      select: { action: true, actorId: true },
    }) as { action: string; actorId: string | null } | null;
    if (!last || last.action !== "listing.close" || last.actorId !== sellerId) {
      throw new Error("This listing cannot be reactivated");
    }
    return db.listing.update({
      where: { id: listingId },
      data: { status: "ACTIVE", publishedAt: new Date() },
    });
  }
  if (status !== "ASSUMED_SOLD") {
    throw new Error("Only an assumed-sold or closed listing can be reactivated");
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
  let moved = 0;
  for (const item of expired as Array<{
    id: string;
    sellerId: string;
    title: string;
  }>) {
    // Guarded update: a concurrent cron run or a seller action
    // that already moved this listing makes this a no-op, so the
    // seller is never notified twice. Idempotent.
    const res = await db.listing.updateMany({
      where: { id: item.id, status: "RESERVED" },
      data: { status: "ASSUMED_SOLD", assumedSoldAt: now },
    });
    if ((res as { count: number }).count === 0) continue;
    moved += 1;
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
  return moved;
}
