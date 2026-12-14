// HatBodol — public Gallery list.
// GET /api/gallery?type=all|video|photo&sort=manual|newest|
//   oldest&page=&perPage= — published items only. The home section
//   asks for perPage=6, the /gallery page paginates 12 at a
//   time with the filter + sort controls. Cached (docs/cache.md);
//   gallery mutations expire the tag.

import { parseGallerySort, parseGalleryType } from "@/lib/gallery";
import { getPublicGalleryCached } from "@/lib/public-data";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const perPage = Math.min(
    50,
    Math.max(1, Number(searchParams.get("perPage") ?? "12") || 12),
  );
  const sort = parseGallerySort(searchParams.get("sort"));
  const type = parseGalleryType(searchParams.get("type"));
  return Response.json(await getPublicGalleryCached(type, sort, page, perPage));
}
