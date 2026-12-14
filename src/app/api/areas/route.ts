// HatBodol — public effectively-enabled AREA nodes, for the feed filter.
// Reading search params keeps the route dynamic.

import { listAvailableAddresses } from "@/lib/addresses";

export async function GET(request: Request) {
  void new URL(request.url).searchParams.get("all");
  const nodes = await listAvailableAddresses();
  const areas = nodes
    .filter((n) => n.level === "AREA")
    .map((n) => ({ id: n.id, slug: n.slug, nameBn: n.nameBn, nameEn: n.nameEn }));
  return Response.json({ areas });
}
