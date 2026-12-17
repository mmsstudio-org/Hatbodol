// HatBadal — mark a listing sold. Seller any time; the reserved
// buyer only after the admin-set delay from accept/reserve
// (buyer_sold_delay_hours). Too early is a 403 with the unlock
// time, enforced here on the server, not just in the UI.
// POST /api/listings/[id]/sold

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import { markListingSold, SoldMarkTooEarlyError } from "@/lib/listings";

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
    await markListingSold(id, session.user.id);
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof SoldMarkTooEarlyError) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((e.unlockAt.getTime() - Date.now()) / 1000),
      );
      return Response.json(
        {
          error: e.message,
          code: "sold_too_early",
          unlockAt: e.unlockAt.toISOString(),
          retryAfterSeconds,
        },
        { status: 403, headers: { "Retry-After": String(retryAfterSeconds) } },
      );
    }
    return Response.json(
      { error: (e as Error).message || "Could not mark sold" },
      { status: 400 },
    );
  }
}
