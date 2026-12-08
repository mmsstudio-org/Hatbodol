// HatBodol — public address picker API.
// GET /api/addresses?parentId=<id> — children of a node, only the
// effectively-enabled ones (a parent that is OFF hides its whole
// subtree). No parentId returns the Divisions.
// The cascade is Division > District > Upazila > Area (manual).
// Response: [{ id, slug, nameBn, nameEn, level, hasChildren }]

import { listAvailableAddresses } from "@/lib/addresses";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parentId = searchParams.get("parentId");
  const nodes = await listAvailableAddresses();
  const children = nodes.filter((n) => n.parentId === parentId);
  const childIds = new Set(nodes.map((n) => n.parentId).filter(Boolean));
  return Response.json(
    children.map((n) => ({
      id: n.id,
      slug: n.slug,
      nameBn: n.nameBn,
      nameEn: n.nameEn,
      level: n.level,
      hasChildren: childIds.has(n.id),
    })),
  );
}
