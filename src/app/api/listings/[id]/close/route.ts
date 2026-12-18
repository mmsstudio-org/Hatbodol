// HatBadal — seller closes an active listing (sold outside).
// POST /api/listings/[id]/close

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import { closeListing } from "@/lib/listings";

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
    await closeListing(id, session.user.id);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "Could not close listing" },
      { status: 400 },
    );
  }
}
