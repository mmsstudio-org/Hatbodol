// HatBodol — public enabled categories, for the feed + post flow.
// Reading search params keeps the route dynamic.

import db from "@/lib/db";

export async function GET(request: Request) {
  void new URL(request.url).searchParams.get("all");
  const rows = await db.category.findMany({
    where: { isEnabled: true },
    orderBy: { sortOrder: "asc" },
    select: { key: true, labelBn: true, labelEn: true },
  });
  return Response.json({ categories: rows });
}
