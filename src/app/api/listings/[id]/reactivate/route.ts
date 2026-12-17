// HatBadal — reactivate an assumed-sold listing within 7 days (seller).
// POST /api/listings/[id]/reactivate

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import { reactivateListing } from "@/lib/listings";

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
    await reactivateListing(id, session.user.id);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "Could not reactivate" },
      { status: 400 },
    );
  }
}
