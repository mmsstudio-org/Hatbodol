// HatBodol — public profile.
// GET /api/users/[id]?page= — anyone can see the user's active
// listings. No email, phone or address is ever returned here.

import { getPublicProfile } from "@/lib/users";
import { getUserActiveListings } from "@/lib/listings";
import { toListingCard } from "@/lib/shop";
import { auth } from "@/auth";
import { favoriteIdSet } from "@/lib/favorites";

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const { id } = await props.params;
  const profile = await getPublicProfile(id);
  if (!profile) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  const listings = await getUserActiveListings(id, page, 8);
  const session = await auth();
  const favIds = await favoriteIdSet(
    session?.user?.id,
    (listings.items as never[]).map((l) => (l as { id: string }).id),
  );
  return Response.json({
    user: profile,
    items: (listings.items as never[]).map((l) =>
      toListingCard(l as never, favIds.has((l as { id: string }).id)),
    ),
    total: listings.total,
    page: listings.page,
    perPage: listings.perPage,
    totalPages: listings.totalPages,
  });
}
