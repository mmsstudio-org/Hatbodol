// HatBodol — decline a proposal. POST /api/proposals/[id]/reject (seller).

import { auth } from "@/auth";
import { rejectProposal } from "@/lib/proposals";

export async function POST(
  _request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await props.params;
  try {
    await rejectProposal(id, session.user.id);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "Could not decline proposal" },
      { status: 400 },
    );
  }
}
