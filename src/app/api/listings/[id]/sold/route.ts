// HatBodol — mark a listing sold. Seller or the reserved buyer.
// POST /api/listings/[id]/sold

import { auth } from "@/auth";
import { markListingSold } from "@/lib/listings";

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
    await markListingSold(id, session.user.id);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "Could not mark sold" },
      { status: 400 },
    );
  }
}
