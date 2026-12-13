// HatBodol — own profile.
// GET /api/profile — signed in. Real user row, deal stats, favourites
// (as listing cards), weekly posts left, notification preferences and
// the saved area with its ancestor path (so the profile settings
// picker can preselect it instead of auto-selecting something else).
// PATCH /api/profile { notifyProposal?, notifyReserve?, notifyReport? }
// — persist notification preferences.
// DELETE /api/profile { confirm: true } — delete the account for
// real. Listings, proposals and reports have no cascade in the
// schema, so they are removed explicitly in one transaction; the
// rest (accounts, sessions, favourites, notifications, push tokens,
// phone verifications, roles, blocks, waitlists) cascade from User,
// and donations, audit logs and site settings keep their rows with
// the user reference nulled. A Super Admin cannot delete their own
// account here, and an account that authored blog posts must have
// those reassigned or removed first, so published content is never
// silently destroyed.

import { auth } from "@/auth";
import db from "@/lib/db";
import { getMyProfile } from "@/lib/users";
import { getWeeklyPostsLeft } from "@/lib/limits";
import { toListingCard } from "@/lib/shop";

interface AreaNodeRow {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  parent: AreaNodeRow | null;
}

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
  const [posts, extra, activeListings] = await Promise.all([
    getWeeklyPostsLeft(session.user.id),
    db.user.findUnique({
      where: { id: session.user.id },
      select: {
        emailVerified: true,
        notifyProposal: true,
        notifyReserve: true,
        notifyReport: true,
        area: {
          select: {
            id: true,
            slug: true,
            nameBn: true,
            nameEn: true,
            parent: {
              select: {
                id: true,
                slug: true,
                nameBn: true,
                nameEn: true,
                parent: {
                  select: {
                    id: true,
                    slug: true,
                    nameBn: true,
                    nameEn: true,
                    parent: {
                      select: {
                        id: true,
                        slug: true,
                        nameBn: true,
                        nameEn: true,
                        parent: {
                          select: {
                            id: true,
                            slug: true,
                            nameBn: true,
                            nameEn: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
    db.listing.count({
      where: { sellerId: session.user.id, status: "ACTIVE" },
    }),
  ]);
  const u = profile.user as {
    id: string;
    name: string | null;
    firstName: string | null;
    email: string | null;
    image: string | null;
    phone: string | null;
    phoneVerifiedAt: Date | null;
    role: string;
    supporter: boolean;
    confirmedDeals: number;
    createdAt: Date;
    area: { nameBn: string; nameEn: string } | null;
  };
  const e = extra as {
    emailVerified: Date | null;
    notifyProposal: boolean;
    notifyReserve: boolean;
    notifyReport: boolean;
    area: AreaNodeRow | null;
  } | null;
  // Ancestor ids from division down to the saved area.
  const areaPath: string[] = [];
  for (let node = e?.area ?? null; node; node = node.parent) {
    areaPath.unshift(node.id);
  }
  return Response.json({
    user: {
      id: u.id,
      name: u.name,
      firstName: u.firstName,
      email: u.email,
      emailVerified: Boolean(e?.emailVerified),
      image: u.image,
      phone: u.phone,
      phoneVerified: Boolean(u.phoneVerifiedAt),
      role: u.role,
      supporter: u.supporter,
      confirmedDeals: u.confirmedDeals,
      createdAt: u.createdAt.toISOString(),
      areaBn: u.area?.nameBn ?? null,
      areaEn: u.area?.nameEn ?? null,
      areaSlug: e?.area?.slug ?? null,
      areaPath,
    },
    stats: {
      activeListings,
      confirmedDeals: u.confirmedDeals,
      sold: profile.sold,
      bought: profile.bought,
    },
    notify: {
      proposal: e?.notifyProposal ?? true,
      reserve: e?.notifyReserve ?? true,
      report: e?.notifyReport ?? false,
    },
    weeklyPosts: posts,
    favorites: (profile.favorites as never[]).map((f) =>
      toListingCard((f as { listing: never }).listing as never, true),
    ),
    favoritesTotal: profile.favoritesTotal,
  });
}

const NOTIFY_FIELDS = {
  proposal: "notifyProposal",
  reserve: "notifyReserve",
  report: "notifyReport",
} as const;

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const data: Record<string, boolean> = {};
  for (const [key, field] of Object.entries(NOTIFY_FIELDS)) {
    if (key in body) {
      if (typeof body[key] !== "boolean") {
        return Response.json(
          { error: `${key} must be a boolean` },
          { status: 400 },
        );
      }
      data[field] = body[key] as boolean;
    }
  }
  if (Object.keys(data).length === 0) {
    return Response.json({ error: "Nothing to update" }, { status: 400 });
  }
  const updated = (await db.user.update({
    where: { id: session.user.id },
    data,
    select: {
      notifyProposal: true,
      notifyReserve: true,
      notifyReport: true,
    },
  })) as {
    notifyProposal: boolean;
    notifyReserve: boolean;
    notifyReport: boolean;
  };
  return Response.json({
    notify: {
      proposal: updated.notifyProposal,
      reserve: updated.notifyReserve,
      report: updated.notifyReport,
    },
  });
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { confirm?: unknown } = {};
  try {
    body = (await request.json()) as { confirm?: unknown };
  } catch {
    body = {};
  }
  if (body.confirm !== true) {
    return Response.json(
      { error: "Confirmation required", code: "confirm_required" },
      { status: 400 },
    );
  }
  const userId = session.user.id;
  const user = (await db.user.findUnique({
    where: { id: userId },
    select: { role: true, _count: { select: { blogPosts: true } } },
  })) as { role: string; _count: { blogPosts: number } } | null;
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  if (user.role === "SUPER_ADMIN") {
    return Response.json(
      {
        error: "Super Admin accounts cannot be deleted here",
        code: "super_admin",
      },
      { status: 409 },
    );
  }
  if (user._count.blogPosts > 0) {
    return Response.json(
      {
        error: "Account has blog posts",
        code: "has_blog_posts",
      },
      { status: 409 },
    );
  }
  await db.$transaction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (tx: any) => {
    // Reports first: reporter is required, and reports on my
    // listings would otherwise survive with a nulled listing.
    await tx.report.deleteMany({
      where: {
        OR: [
          { reporterId: userId },
          { targetUserId: userId },
          { resolvedById: userId },
          { listing: { sellerId: userId } },
        ],
      },
    });
    // Notifications other users hold about my listings or proposals.
    await tx.notification.deleteMany({
      where: {
        OR: [
          { listing: { sellerId: userId } },
          { proposal: { buyerId: userId } },
        ],
      },
    });
    await tx.proposal.deleteMany({ where: { buyerId: userId } });
    // Cascades listing images, proposals on them, favourites and
    // listing blocks.
    await tx.listing.deleteMany({ where: { sellerId: userId } });
    // Cascades accounts, sessions, favourites, notifications, push
    // tokens, phone verifications, roles, blocks and waitlists.
    // Donations, audit logs, site settings and MCP keys keep their
    // rows with the user reference set to null.
      await tx.user.delete({ where: { id: userId } });
    },
  );
  return Response.json({ ok: true });
}
