// HatBadal — release a reserved listing back to ACTIVE (seller only).
// POST /api/listings/[id]/release

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import db from "@/lib/db";
import { releaseListing } from "@/lib/listings";
import { notifyUser } from "@/lib/push";

export async function POST(
  _request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const __guard = guardJsonMutation(_request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await props.params;
  try {
    const listing = await releaseListing(id, session.user.id);
    const l = listing as { reservedProposalId: string | null };
    void l;
    // Tell the released buyer the reservation ended.
    const released = await db.proposal.findFirst({
      where: { listingId: id, status: "RELEASED" },
      orderBy: { updatedAt: "desc" },
    });
    if (released) {
      await notifyUser({
        userId: (released as { buyerId: string }).buyerId,
        type: "RESERVED",
        titleBn: "রিজার্ভ ছেড়ে দেওয়া হয়েছে",
        titleEn: "The reservation was released",
        listingId: id,
        proposalId: (released as { id: string }).id,
        url: "/proposals",
      }).catch(() => undefined);
    }
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "Could not release" },
      { status: 400 },
    );
  }
}
