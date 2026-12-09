// HatBodol — public enabled categories, for the feed + post flow.
// Each row also carries `count`: ACTIVE book listings in that
// category, so the home category cards show real numbers instead of
// static sample counts (Batch 2 Step 8). Reading search params
// keeps the route dynamic.

import db from "@/lib/db";

export async function GET(request: Request) {
  void new URL(request.url).searchParams.get("all");
  const [rows, counts] = await Promise.all([
    db.category.findMany({
      where: { isEnabled: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, key: true, labelBn: true, labelEn: true },
    }),
    db.listing.groupBy({
      by: ["categoryId"],
      where: { status: "ACTIVE", module: "BOOKS" },
      _count: { _all: true },
    }),
  ]);
  const byCategory = new Map(
    (counts as { categoryId: string; _count: { _all: number } }[]).map(
      (c) => [c.categoryId, c._count._all],
    ),
  );
  return Response.json({
    categories: (
      rows as { id: string; key: string; labelBn: string; labelEn: string }[]
    ).map((r) => ({
      key: r.key,
      labelBn: r.labelBn,
      labelEn: r.labelEn,
      count: byCategory.get(r.id) ?? 0,
    })),
  });
}
