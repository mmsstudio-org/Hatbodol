// HatBodol — public Gallery list.
// GET /api/gallery?type=all|video|photo&sort=manual|newest|
//   oldest&page=&perPage= — published items only. The home section
//   asks for perPage=6, the /gallery page paginates 12 at a
//   time with the filter + sort controls.

import db from "@/lib/db";
import {
  galleryOrderBy,
  parseGallerySort,
  parseGalleryType,
  toGalleryCard,
  type GalleryRow,
} from "@/lib/gallery";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const perPage = Math.min(
    50,
    Math.max(1, Number(searchParams.get("perPage") ?? "12") || 12),
  );
  const sort = parseGallerySort(searchParams.get("sort"));
  const type = parseGalleryType(searchParams.get("type"));

  const where: Record<string, unknown> = { isPublished: true };
  if (type) where.type = type;

  const [items, total] = await Promise.all([
    db.galleryItem.findMany({
      where,
      orderBy: galleryOrderBy(sort),
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.galleryItem.count({ where }),
  ]);
  return Response.json({
    items: (items as GalleryRow[]).map(toGalleryCard),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
