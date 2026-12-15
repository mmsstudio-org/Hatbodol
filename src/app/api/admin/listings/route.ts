// HatBodol — admin listings list.
// GET /api/admin/listings?status=all|REVIEW|ACTIVE|...&module=all|BOOKS|...&q=&page=1
//   Admin / Super Admin. Search covers title, slug, listing ID,
//   author, and seller name / email / phone. Counts respect the
//   search text but not the selected status tab.

import { adminSession, pageParams } from "@/lib/admin-guard";
import { AREA_CHAIN_SELECT, locationParts, type AreaChainNode } from "@/lib/location-display";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";
import { soldRevertDeadline } from "@/lib/listings";
import { getSoldRevertWindowDays } from "@/lib/site-settings";
import { listingOrderBy, parseSort } from "@/lib/listing-sort";

const MODULES = [
  "BOOKS",
  "NEW_BOOKS",
  "MESS_SEATS",
  "HOUSEHOLD_ITEMS",
  "MESS_LEAVING",
  "GIVEAWAY",
  "BOOK_SWAP",
] as const;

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
  const rawModule = (searchParams.get("module") ?? "all")
    .trim()
    .toUpperCase();
  const moduleFilter =
    rawModule === "ALL" ||
    !(MODULES as readonly string[]).includes(rawModule)
      ? "ALL"
      : rawModule;
  const where: Record<string, unknown> = { ...searchWhere };
  if (status !== "ALL") where.status = status;
  if (moduleFilter !== "ALL") where.module = moduleFilter;
  const [items, total, grouped, moduleGrouped] = await Promise.all([
    db.listing.findMany({
      where,
      include: {
        category: { select: { labelBn: true, labelEn: true } },
        area: { select: AREA_CHAIN_SELECT },
        seller: {
          select: { id: true, firstName: true, displayName: true, name: true },
        },
        images: { orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1 },
        reservedProposal: { select: { buyerId: true } },
        _count: { select: { proposals: true, reports: true } },
      },
      orderBy: listingOrderBy(parseSort(searchParams.get("sort"))),
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.listing.count({ where }),
    db.listing.groupBy({
      by: ["status"],
      where: searchWhere,
      _count: { _all: true },
    }),
    db.listing.groupBy({
      by: ["module"],
      where: searchWhere,
      _count: { _all: true },
    }),
  ]);
  const moduleCounts: Record<string, number> = { all: 0 };
  for (const key of MODULES) moduleCounts[key.toLowerCase()] = 0;
  for (const row of moduleGrouped as {
    module: string;
    _count: { _all: number };
  }[]) {
    moduleCounts[row.module.toLowerCase()] = row._count._all;
    moduleCounts.all += row._count._all;
  }
  const counts: Record<string, number> = { all: 0 };
  for (const key of STATUSES) counts[key.toLowerCase()] = 0;
  for (const row of grouped as {
    status: string;
    _count: { _all: number };
  }[]) {
    counts[row.status.toLowerCase()] = row._count._all;
    counts.all += row._count._all;
  }
  const revertWindowDays = await getSoldRevertWindowDays();
  return Response.json({
    items: (
      items as {
        id: string;
        slug: string;
        title: string;
        author: string;
        price: number;
        status: string;
        module: string;
        createdAt: Date;
        category: { labelBn: string; labelEn: string };
        area: AreaChainNode;
        seller: { id: string; firstName: string | null; name: string | null };
        images: { url: string }[];
        soldMarkedById: string | null;
        soldAt: Date | null;
        reservedProposal: { buyerId: string } | null;
        _count: { proposals: number; reports: number };
      }[]
    ).map((l) => ({
      id: l.id,
      slug: l.slug,
      title: l.title,
      author: l.author,
      price: l.price,
      status: l.status,
      module: l.module,
      createdAt: l.createdAt.toISOString(),
      categoryBn: l.category.labelBn,
      categoryEn: l.category.labelEn,
      areaBn: l.area.nameBn,
      areaEn: l.area.nameEn,
      upazilaBn: locationParts(l.area)?.upazilaBn ?? null,
      upazilaEn: locationParts(l.area)?.upazilaEn ?? null,
      districtBn: locationParts(l.area)?.districtBn ?? null,
      districtEn: locationParts(l.area)?.districtEn ?? null,
      sellerId: l.seller.id,
      sellerName: effectiveDisplayName(l.seller) || "",
      coverUrl: l.images[0]?.url ?? null,
      soldMarkedByBuyer: Boolean(
        l.reservedProposal &&
          l.soldMarkedById === l.reservedProposal.buyerId,
      ),
      soldRevertDeadline: (() => {
        const d = soldRevertDeadline(l.soldAt, revertWindowDays);
        return d ? d.toISOString() : null;
      })(),
      soldRevertExpired: (() => {
        const d = soldRevertDeadline(l.soldAt, revertWindowDays);
        return Boolean(d && Date.now() > d.getTime());
      })(),
      proposalsCount: l._count.proposals,
      reportsCount: l._count.reports,
    })),
    total,
    counts,
    moduleCounts,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
