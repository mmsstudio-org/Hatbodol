// HatBodol — admin listings list.
// GET /api/admin/listings?status=all|REVIEW|ACTIVE|...&q=&page=1
//   Admin / Super Admin. Search covers title, slug, listing ID,
//   author, and seller name / email / phone. Counts respect the
//   search text but not the selected status tab.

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
  // The UI sends lowercase tab keys ("all", "active", ...). "all"
  // must mean no status filter at all. The old fallback kept the
  // lowercase string "all" and then compared it with "ALL", so All
  // queried status = "all" and missed every real listing.
  const status =
    rawStatus === "ALL" ||
    !(STATUSES as readonly string[]).includes(rawStatus)
      ? "ALL"
      : rawStatus;
  const searchWhere: Record<string, unknown> = {};
  if (q) {
    const digits = q.replace(/\D/g, "");
    searchWhere.OR = [
      { id: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { title: { contains: q, mode: "insensitive" } },
      { author: { contains: q, mode: "insensitive" } },
      { seller: { name: { contains: q, mode: "insensitive" } } },
      { seller: { firstName: { contains: q, mode: "insensitive" } } },
      { seller: { email: { contains: q, mode: "insensitive" } } },
      { seller: { phone: { contains: q } } },
      ...(digits && digits !== q
        ? [{ seller: { phone: { contains: digits } } }]
        : []),
    ];
  }
  const where: Record<string, unknown> = { ...searchWhere };
  if (status !== "ALL") where.status = status;
  const [items, total, grouped] = await Promise.all([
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
    db.listing.groupBy({
      by: ["status"],
      where: searchWhere,
      _count: { _all: true },
    }),
  ]);
  const counts: Record<string, number> = { all: 0 };
  for (const key of STATUSES) counts[key.toLowerCase()] = 0;
  for (const row of grouped as {
    status: string;
    _count: { _all: number };
  }[]) {
    counts[row.status.toLowerCase()] = row._count._all;
    counts.all += row._count._all;
  }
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
    counts,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
