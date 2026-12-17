// HatBadal — favourites.
// GET /api/favorites?page= — signed in. My favourited listings as
//   cards, newest first, paginated. Sold/hidden listings stay with
//   their status so they can be seen and removed.
// POST /api/favorites { listingId } — signed in. Toggles: adds
//   when absent (ACTIVE listings only), removes when present.
//   Returns { ok, favorited, listingId }.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import { listFavorites, toggleFavorite } from "@/lib/favorites";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  return Response.json(await listFavorites(session.user.id, page));
}

export async function POST(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limited = await enforceRateLimit({
    bucket: "favorite_toggle",
    request,
    userId: session.user.id,
    userLimitKey: "rate_limit_favorite_user_per_hour",
    ipLimitKey: "rate_limit_favorite_ip_per_hour",
  });
  if (limited) return limited;
  let body: { listingId?: unknown };
  try {
    body = (await request.json()) as { listingId?: unknown };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const listingId =
    typeof body.listingId === "string" ? body.listingId.trim() : "";
  if (!listingId) {
    return Response.json({ error: "listingId is required" }, { status: 400 });
  }
  const result = await toggleFavorite(session.user.id, listingId);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json({
    ok: true,
    favorited: result.favorited,
    listingId,
  });
}
