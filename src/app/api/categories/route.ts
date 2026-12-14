// HatBodol — public enabled categories, for the feed + post flow.
// Each row also carries `count`: ACTIVE book listings in that
// category, so the home category cards show real numbers instead of
// static sample counts (Batch 2 Step 8). Cached (docs/cache.md);
// listing and category mutations expire the tag. Reading search
// params keeps the route dynamic.

import { getPublicCategoriesCached } from "@/lib/public-data";

export async function GET(request: Request) {
  void new URL(request.url).searchParams.get("all");
  return Response.json({ categories: await getPublicCategoriesCached() });
}
