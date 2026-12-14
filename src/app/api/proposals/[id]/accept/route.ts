// HatBodol — accept a proposal. Accepting reserves exactly one buyer
// for 72 hours: the listing becomes RESERVED and disappears from the
// public feed. POST /api/proposals/[id]/accept (seller only).

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import db from "@/lib/db";
import { acceptProposal } from "@/lib/proposals";
import { reserveListing } from "@/lib/listings";
import { notifyUser } from "@/lib/push";

export async function POST(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await props.params;
  try {
    const proposal = await db.proposal.findUnique({
      where: { id },
      include: { listing: true },
    });
    if (!proposal) {
      return Response.json({ error: "Proposal not found" }, { status: 404 });
    }
    const p = proposal as { listingId: string; buyerId: string };
    const listing = (proposal as { listing: { status: string } }).listing;
    if (listing.status !== "ACTIVE") {
      return Response.json(
        { error: "Only an active listing can be reserved" },
        { status: 400 },
      );
    }
    const body = (await request.json().catch(() => ({}))) as {
      sellerNote?: unknown;
      sellerShareContact?: unknown;
    };
    if (
      typeof body.sellerNote === "string" &&
      body.sellerNote.trim().length > 300
    ) {
      return Response.json(
        { error: "Seller note is too long" },
        { status: 400 },
      );
    }
    await acceptProposal(id, session.user.id, {
      sellerNote: body.sellerNote,
      sellerShareContact: body.sellerShareContact,
    });
    await reserveListing(p.listingId, id, session.user.id);
    await notifyUser({
      userId: p.buyerId,
      type: "RESERVED",
      titleBn: "আপনার জন্য বইটি রিজার্ভ করা হয়েছে",
      titleEn: "The book is reserved for you",
      listingId: p.listingId,
      proposalId: id,
      url: "/proposals",
    }).catch(() => undefined);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "Could not accept proposal" },
      { status: 400 },
    );
  }
}
