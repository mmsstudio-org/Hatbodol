// HatBodol — one user's listings for Admin > Users.
// GET /api/admin/users/[id]/listings?page=1 — Admin / Super Admin.
// The admin can deactivate any post from the user row; the hide
// action lives on the [listingId] route below.

import { adminSession, pageParams } from "@/lib/admin-guard";
import db from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.users" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const { page, perPage } = pageParams(request, 10);
  const where = { sellerId: id };
  const [items, total] = await Promise.all([
    db.listing.findMany({
      where,
      select: {
        id: true,
        slug: true,
        title: true,
        author: true,
        module: true,
        price: true,
        status: true,
        createdAt: true,
        area: { select: { nameBn: true, nameEn: true } },
        images: { orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1 },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.listing.count({ where }),
  ]);
  return Response.json({
    items: (
      items as {
        id: string;
        slug: string;
        title: string;
        author: string | null;
        module: string;
        price: number;
        status: string;
        createdAt: Date;
        area: { nameBn: string; nameEn: string };
        images: { url: string }[];
      }[]
    ).map((l) => ({
      id: l.id,
      slug: l.slug,
      title: l.title,
      price: l.price,
      status: l.status,
      createdAt: l.createdAt.toISOString(),
      areaBn: l.area.nameBn,
      areaEn: l.area.nameEn,
      author: l.author,
      module: l.module,
      coverUrl: l.images[0]?.url ?? null,
    })),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
