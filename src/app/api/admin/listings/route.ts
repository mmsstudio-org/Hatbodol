// HatBodol — admin listings list.
// GET /api/admin/listings?status=all|REVIEW|ACTIVE|...&q=&page=1
//   Admin / Super Admin. Search covers title, author and seller name.

import { adminSession, pageParams } from "@/lib/admin-guard";
import db from "@/lib/db";

const STATUSES = [
  "REVIEW",
  "ACTIVE",
  "RESERVED",
  "SOLD",
  "ASSUMED_SOLD",
  "EXPIRED",
  "REJECTED",
  "HIDDEN",
] as const;

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.listings" });
  if (!gate.ok) return gate.response;
  const { searchParams } = new URL(request.url);
  const { page, perPage } = pageParams(request, 10);
  const q = (searchParams.get("q") ?? "").trim();
  const rawStatus = (searchParams.get("status") ?? "all").trim().toUpperCase();
  const status = (STATUSES as readonly string[]).includes(rawStatus)
    ? rawStatus
    : "all";
  const where: Record<string, unknown> = {};
  if (status !== "ALL") where.status = status;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { author: { contains: q, mode: "insensitive" } },
      { seller: { name: { contains: q, mode: "insensitive" } } },
      { seller: { firstName: { contains: q, mode: "insensitive" } } },
    ];
  }
  const [items, total] = await Promise.all([
    db.listing.findMany({
      where,
      include: {
        category: { select: { labelBn: true, labelEn: true } },
        area: { select: { nameBn: true, nameEn: true } },
        seller: {
          select: { id: true, firstName: true, name: true },
        },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { proposals: true, reports: true } },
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
        author: string;
        price: number;
        status: string;
        createdAt: Date;
        category: { labelBn: string; labelEn: string };
        area: { nameBn: string; nameEn: string };
        seller: { id: string; firstName: string | null; name: string | null };
        images: { url: string }[];
        _count: { proposals: number; reports: number };
      }[]
    ).map((l) => ({
      id: l.id,
      slug: l.slug,
      title: l.title,
      author: l.author,
      price: l.price,
      status: l.status,
      createdAt: l.createdAt.toISOString(),
      categoryBn: l.category.labelBn,
      categoryEn: l.category.labelEn,
      areaBn: l.area.nameBn,
      areaEn: l.area.nameEn,
      sellerId: l.seller.id,
      sellerName: l.seller.firstName || l.seller.name || "",
      coverUrl: l.images[0]?.url ?? null,
      proposalsCount: l._count.proposals,
      reportsCount: l._count.reports,
    })),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
