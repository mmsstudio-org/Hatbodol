// HatBodol — public Hall of Fame list.
// GET /api/hall-of-fame?type=all|video|photo&sort=manual|newest|
//   oldest&page=&perPage= — published items only. The home section
//   asks for perPage=6, the /hall-of-fame page paginates 12 at a
//   time with the filter + sort controls.

import db from "@/lib/db";
import {
  hallOfFameOrderBy,
  parseHallOfFameSort,
  parseHallOfFameType,
  toHallOfFameCard,
  type HallOfFameRow,
} from "@/lib/hall-of-fame";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const perPage = Math.min(
    50,
    Math.max(1, Number(searchParams.get("perPage") ?? "12") || 12),
  );
  const sort = parseHallOfFameSort(searchParams.get("sort"));
  const type = parseHallOfFameType(searchParams.get("type"));

  const where: Record<string, unknown> = { isPublished: true };
  if (type) where.type = type;

  const [items, total] = await Promise.all([
    db.hallOfFameItem.findMany({
      where,
      orderBy: hallOfFameOrderBy(sort),
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.hallOfFameItem.count({ where }),
  ]);
  return Response.json({
    items: (items as HallOfFameRow[]).map(toHallOfFameCard),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
