// HatBodol — own profile.
// GET /api/profile — signed in. Real user row, deal stats, favourites
// (as listing cards) and weekly posts left.

import { auth } from "@/auth";
import { getMyProfile } from "@/lib/users";
import { getWeeklyPostsLeft } from "@/lib/limits";
import { toListingCard } from "@/lib/shop";

export async function GET(request: Request) {
  void new URL(request.url).searchParams.get("all");
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const profile = await getMyProfile(session.user.id);
  if (!profile) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  const posts = await getWeeklyPostsLeft(session.user.id);
  const u = profile.user as {
    id: string;
    name: string | null;
    firstName: string | null;
    email: string | null;
    image: string | null;
    phone: string | null;
    phoneVerifiedAt: Date | null;
    idVerifiedAt: Date | null;
    verificationLevel: string;
    role: string;
    supporter: boolean;
    confirmedDeals: number;
    createdAt: Date;
    area: { nameBn: string; nameEn: string } | null;
  };
  return Response.json({
    user: {
      id: u.id,
      name: u.name,
      firstName: u.firstName,
      email: u.email,
      image: u.image,
      phone: u.phone,
      phoneVerified: Boolean(u.phoneVerifiedAt),
      idVerified: Boolean(u.idVerifiedAt),
      verificationLevel: u.verificationLevel,
      role: u.role,
      supporter: u.supporter,
      confirmedDeals: u.confirmedDeals,
      createdAt: u.createdAt.toISOString(),
      areaBn: u.area?.nameBn ?? null,
      areaEn: u.area?.nameEn ?? null,
    },
    stats: {
      confirmedDeals: u.confirmedDeals,
      sold: profile.sold,
      bought: profile.bought,
    },
    weeklyPosts: posts,
    favorites: (profile.favorites as never[]).map((f) =>
      toListingCard(
        (f as { listing: never }).listing as never,
      ),
    ),
  });
}
