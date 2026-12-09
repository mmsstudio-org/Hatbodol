// HatBodol — proposal data access.
// No long chat. A buyer sends a Proposal (note, offer price, safe
// meetup point, preferred time, optional contact). The seller sees
// all proposals on a listing and can Reserve exactly one buyer.
// A buyer can send proposals to many listings, within the daily /
// active-proposal limits in src/lib/limits.ts.

import db from "@/lib/db";

export interface SendProposalInput {
  listingId: string;
  buyerId: string;
  offerPrice: number;
  meetupPoint: string;
  preferredTime: string;
  note: string;
  contact?: string;
  riskUnderstood: boolean;
}

export async function sendProposal(input: SendProposalInput) {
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
  const proposal = await db.proposal.create({
    data: {
      listingId: input.listingId,
      buyerId: input.buyerId,
      offerPrice: input.offerPrice,
      meetupPoint: input.meetupPoint,
      preferredTime: input.preferredTime,
      note: input.note,
      contact: input.contact ?? null,
      riskUnderstood: true,
      status: "PENDING",
    },
  });
  await db.notification.create({
    data: {
      userId: (listing as { sellerId: string }).sellerId,
      type: "NEW_PROPOSAL",
      titleBn: "নতুন প্রস্তাব এসেছে",
      titleEn: "New proposal received",
      listingId: input.listingId,
      proposalId: (proposal as { id: string }).id,
    },
  });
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
          firstName: true,
          name: true,
          verificationLevel: true,
          confirmedDeals: true,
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
          seller: { select: { id: true, firstName: true, name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function acceptProposal(proposalId: string, sellerId: string) {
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
    data: { status: "ACCEPTED", acceptedAt: new Date(), sellerContactRevealed: true },
  });
  await db.notification.create({
    data: {
      userId: p.buyerId,
      type: "ACCEPTED",
      titleBn: "আপনার প্রস্তাব গৃহীত হয়েছে",
      titleEn: "Your proposal was accepted",
      listingId: p.listingId,
      proposalId,
    },
  });
  return updated;
}

/** Seller declines a pending proposal. The buyer is notified. */
export async function rejectProposal(proposalId: string, sellerId: string) {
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
  const updated = await db.proposal.update({
    where: { id: proposalId },
    data: { status: "DECLINED" },
  });
  await db.notification.create({
    data: {
      userId: p.buyerId,
      type: "REPORT_UPDATE",
      titleBn: "আপনার প্রস্তাব গৃহীত হয়নি",
      titleEn: "Your proposal was not accepted",
      listingId: p.listingId,
      proposalId,
    },
  });
  return updated;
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
                firstName: true,
                name: true,
                phone: true,
                verificationLevel: true,
                confirmedDeals: true,
              },
            },
          },
        },
        buyer: {
          select: {
            id: true,
            firstName: true,
            name: true,
            verificationLevel: true,
            confirmedDeals: true,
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
