// HatBadal — proposal data access.
// No long chat. A buyer sends a Proposal (note, offer price, safe
// meetup point, preferred time, optional contact). The seller sees
// all proposals on a listing and can Reserve exactly one buyer.
// A buyer can send proposals to many listings, within the daily /
// active-proposal limits in src/lib/limits.ts.

import db from "@/lib/db";
import { AREA_CHAIN_SELECT } from "@/lib/location-display";
import { notifyUser, sendPushToUser } from "@/lib/push";
import {
  ACTIVE_PROPOSAL_STATUSES,
  PROPOSAL_SEND_MESSAGES,
  normalizeDeclineReason,
  proposalSendBlocker,
} from "@/lib/proposal-rules";

export interface SendProposalInput {
  listingId: string;
  buyerId: string;
  offerPrice: number;
  meetupPoint: string;
  preferredTime: string;
  preferredTimeAt?: Date | null;
  note: string;
  contact?: string;
  riskUnderstood: boolean;
}

export async function sendProposal(input: SendProposalInput) {
  const { assertNotSuspended } = await import("@/lib/users");
  await assertNotSuspended(input.buyerId);
  if (!input.riskUnderstood) {
    throw new Error("You must confirm you understand the risks");
  }
  const listing = await db.listing.findUnique({
    where: { id: input.listingId },
  });
  if (!listing || (listing as { status: string }).status !== "ACTIVE") {
    throw new Error("This listing is not active");
  }
  if ((listing as { sellerId: string }).sellerId === input.buyerId) {
    throw new Error("You cannot propose on your own listing");
  }
  // The seller may have been suspended or the module turned off after
  // the listing went live: both must block a new proposal, or the
  // buyer would negotiate with someone who can no longer sell.
  const seller = await db.user.findUnique({
    where: { id: (listing as { sellerId: string }).sellerId },
    select: { suspended: true },
  });
  if ((seller as { suspended?: boolean } | null)?.suspended) {
    throw new Error("This listing is no longer available");
  }
  const { isModuleEnabled, moduleMetaByEnum } = await import("@/lib/modules");
  const meta = moduleMetaByEnum((listing as { module: string }).module);
  if (meta && !(await isModuleEnabled(meta.key))) {
    throw new Error("This module is currently disabled");
  }
  // Re-proposal rules: a DECLINED or RELEASED proposal never bars a
  // fresh one. What bars sending is a per-listing block by the
  // seller, an already active proposal, or the total cap of
  // MAX_PROPOSALS_PER_LISTING proposals on this listing.
  const [totalCount, activeCount, block] = await Promise.all([
    db.proposal.count({
      where: { listingId: input.listingId, buyerId: input.buyerId },
    }),
    db.proposal.count({
      where: {
        listingId: input.listingId,
        buyerId: input.buyerId,
        status: { in: [...ACTIVE_PROPOSAL_STATUSES] as never },
      },
    }),
    db.listingBlock.findUnique({
      where: {
        listingId_buyerId: {
          listingId: input.listingId,
          buyerId: input.buyerId,
        },
      },
      select: { id: true },
    }),
  ]);
  const blocker = proposalSendBlocker({
    blocked: Boolean(block),
    totalCount,
    hasActiveProposal: activeCount > 0,
  });
  if (blocker) {
    const err = new Error(PROPOSAL_SEND_MESSAGES[blocker][1]) as Error & {
      code?: string;
    };
    err.code = blocker;
    throw err;
  }
  const proposal = await db.proposal.create({
    data: {
      listingId: input.listingId,
      buyerId: input.buyerId,
      offerPrice: input.offerPrice,
      meetupPoint: input.meetupPoint,
      preferredTime: input.preferredTime,
      preferredTimeAt: input.preferredTimeAt ?? null,
      note: input.note,
      contact: input.contact ?? null,
      riskUnderstood: true,
      status: "PENDING",
    },
  });
  await notifyUser({
    userId: (listing as { sellerId: string }).sellerId,
    type: "NEW_PROPOSAL",
    titleBn: "নতুন প্রস্তাব এসেছে",
    titleEn: "New proposal received",
    bodyBn: (listing as { title?: string }).title ?? null,
    bodyEn: (listing as { title?: string }).title ?? null,
    listingId: input.listingId,
    proposalId: (proposal as { id: string }).id,
    url: "/proposals",
  }).catch(() => undefined);
  return proposal;
}

export async function getProposalsForListing(listingId: string, sellerId: string) {
  const listing = await db.listing.findUnique({ where: { id: listingId } });
  if (!listing || (listing as { sellerId: string }).sellerId !== sellerId) {
    throw new Error("Listing not found or not yours");
  }
  return db.proposal.findMany({
    where: { listingId },
    include: {
      buyer: {
        select: {
          id: true,
          firstName: true, displayName: true,
          name: true,
          image: true,
          phoneVerifiedAt: true,
          confirmedDeals: true, createdAt: true, suspended: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getMyProposals(buyerId: string, status?: string) {
  return db.proposal.findMany({
    where: { buyerId, ...(status ? { status: status as never } : {}) },
    include: {
      listing: {
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          seller: { select: { id: true, firstName: true, displayName: true, name: true, image: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function acceptProposal(
  proposalId: string,
  sellerId: string,
  options: { sellerNote?: unknown; sellerShareContact?: unknown } = {},
) {
  const sellerNote =
    typeof options.sellerNote === "string" && options.sellerNote.trim()
      ? options.sellerNote.trim().slice(0, 300)
      : null;
  const sellerShareContact = options.sellerShareContact !== false;
  const proposal = await db.proposal.findUnique({
    where: { id: proposalId },
    include: { listing: true },
  });
  if (!proposal) throw new Error("Proposal not found");
  const p = proposal as { listingId: string; buyerId: string; status: string };
  const listing = (proposal as { listing: { sellerId: string } }).listing;
  if (listing.sellerId !== sellerId) {
    throw new Error("Only the seller can accept a proposal");
  }
  if (p.status !== "PENDING") {
    throw new Error("Only a pending proposal can be accepted");
  }
  const updated = await db.proposal.update({
    where: { id: proposalId },
    data: {
      status: "ACCEPTED",
      acceptedAt: new Date(),
      sellerContactRevealed: sellerShareContact,
      sellerNote,
      sellerShareContact,
    },
  });
  await notifyUser({
    userId: p.buyerId,
    type: "ACCEPTED",
    titleBn: "আপনার প্রস্তাব গৃহীত হয়েছে",
    titleEn: "Your proposal was accepted",
    listingId: p.listingId,
    proposalId,
    url: "/proposals",
  }).catch(() => undefined);
  return updated;
}

/** Seller declines a pending proposal, with an optional reason the
 *  proposer sees, and an optional per-listing block. Only the
 *  listing seller can decline or block; an admin cannot block on
 *  the seller's behalf. The buyer is notified, and decline plus
 *  block are audit-logged. */
export async function rejectProposal(
  proposalId: string,
  sellerId: string,
  options: { reason?: unknown; block?: boolean } = {},
) {
  const normalized = normalizeDeclineReason(options.reason);
  if ("error" in normalized) throw new Error(normalized.error);
  const reason = normalized.reason;
  const block = options.block === true;
  const proposal = await db.proposal.findUnique({
    where: { id: proposalId },
    include: { listing: true },
  });
  if (!proposal) throw new Error("Proposal not found");
  const p = proposal as { listingId: string; buyerId: string; status: string };
  const listing = (proposal as { listing: { sellerId: string } }).listing;
  if (listing.sellerId !== sellerId) {
    throw new Error("Only the seller can decline a proposal");
  }
  if (p.status !== "PENDING") {
    throw new Error("Only a pending proposal can be declined");
  }
  const updated = await db.$transaction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (tx: any) => {
      const updated = await tx.proposal.update({
        where: { id: proposalId },
        data: { status: "DECLINED", declineReason: reason },
      });
      if (block) {
        await tx.listingBlock.upsert({
          where: {
            listingId_buyerId: { listingId: p.listingId, buyerId: p.buyerId },
          },
          update: { sellerId },
          create: { listingId: p.listingId, buyerId: p.buyerId, sellerId },
        });
      }
      await tx.notification.create({
        data: {
          userId: p.buyerId,
          type: "REPORT_UPDATE",
          titleBn: "আপনার প্রস্তাব গৃহীত হয়নি",
          titleEn: "Your proposal was not accepted",
          bodyBn: reason ? `কারণ: ${reason}` : null,
          bodyEn: reason ? `Reason: ${reason}` : null,
          listingId: p.listingId,
          proposalId,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: sellerId,
          action: "proposal.decline",
          entityType: "Proposal",
          entityId: proposalId,
          details: {
            listingId: p.listingId,
            buyerId: p.buyerId,
            hasReason: Boolean(reason),
            blocked: block,
          },
        },
      });
      if (block) {
        await tx.auditLog.create({
          data: {
            actorId: sellerId,
            action: "listing_block.create",
            entityType: "Listing",
            entityId: p.listingId,
            details: { buyerId: p.buyerId, proposalId },
          },
        });
      }
      return updated;
    },
  );
  // Push after the transaction commits, with the reason.
  await sendPushToUser(p.buyerId, {
    titleBn: "আপনার প্রস্তাব গৃহীত হয়নি",
    titleEn: "Your proposal was not accepted",
    bodyBn: reason ? `কারণ: ${reason}` : null,
    bodyEn: reason ? `Reason: ${reason}` : null,
    type: "REPORT_UPDATE",
    pref: "proposal",
    url: "/proposals",
  }).catch(() => undefined);
  return updated;
}

/** Seller removes a per-listing block, so the buyer may propose on
 *  that listing again (the total cap still applies). Only the
 *  listing seller can unblock. Audit-logged. */
export async function unblockBuyer(
  listingId: string,
  buyerId: string,
  sellerId: string,
  isAdmin = false,
) {
  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: { sellerId: true },
  });
  if (
    !listing ||
    ((listing as { sellerId: string }).sellerId !== sellerId && !isAdmin)
  ) {
    throw new Error("Only the seller or an admin can unblock a buyer on this listing");
  }
  const removed = await db.listingBlock.deleteMany({
    where: { listingId, buyerId },
  });
  if ((removed as { count: number }).count === 0) {
    throw new Error("This user is not blocked on this listing");
  }
  await db.auditLog.create({
    data: {
      actorId: sellerId,
      action: "listing_block.remove",
      entityType: "Listing",
      entityId: listingId,
      details: { buyerId },
    },
  });
  return { ok: true };
}

export type ProposalBox = "sent" | "received";

/** Paged proposals: sent = I am the buyer; received = on my listings. */
export async function getProposalsPaged(
  userId: string,
  box: ProposalBox,
  status?: string | string[],
  page = 1,
  perPage = 10,
) {
  const where: Record<string, unknown> =
    box === "sent"
      ? { buyerId: userId }
      : { listing: { sellerId: userId } };
  if (Array.isArray(status)) {
    where.status = { in: status as never };
  } else if (status) {
    where.status = status as never;
  }
  const [items, total] = await Promise.all([
    db.proposal.findMany({
      where,
      include: {
        listing: {
          include: {
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
            seller: {
              select: {
                id: true,
                firstName: true, displayName: true,
                name: true,
                image: true,
                phone: true,
                phoneVerifiedAt: true,
                confirmedDeals: true, createdAt: true, suspended: true,
              },
            },
            listingBlocks: { select: { buyerId: true } },
            category: { select: { key: true } },
            area: { select: AREA_CHAIN_SELECT },
          },
        },
        buyer: {
          select: {
            id: true,
            firstName: true, displayName: true,
            name: true,
            image: true,
            phone: true,
            phoneVerifiedAt: true,
            confirmedDeals: true, createdAt: true, suspended: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.proposal.count({ where }),
  ]);
  return { items, total, page, perPage, totalPages: Math.ceil(total / perPage) };
}
