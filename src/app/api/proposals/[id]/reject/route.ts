// HatBadal — decline a proposal (seller only).
// POST /api/proposals/[id]/reject { reason?, block? }
// reason is optional, trimmed, max 300 characters, shown to the
// proposer. block true also blocks the buyer from proposing again
// on this listing only. An empty body declines with no reason.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import { rejectProposal } from "@/lib/proposals";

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
  let body: { reason?: unknown; block?: unknown } = {};
  try {
    const text = await request.text();
    if (text.trim()) body = JSON.parse(text) as typeof body;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  try {
    await rejectProposal(id, session.user.id, {
      reason: body.reason,
      block: body.block === true,
    });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "Could not decline proposal" },
      { status: 400 },
    );
  }
}
