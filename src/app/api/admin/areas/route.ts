// HatBodol — admin areas API (list children of a node).
// GET /api/admin/areas?parentId=<id>&page=1&perPage=20&q=
// Admin / Super Admin only. Unlike the public picker, this returns
// ALL children (enabled and disabled) with their children counts,
// plus the breadcrumb path to the current node. Turning a parent
// OFF hides its whole subtree in public pickers, but the rows stay
// visible here so an admin can turn them back on.

import { auth, currentRole } from "@/auth";
import { listAddressNodes } from "@/lib/addresses";
import { createLocation } from "@/lib/location-admin";

const PER_PAGE = 20;

export async function GET(request: Request) {
  const role = await currentRole();
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const parentId = searchParams.get("parentId");
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const perPage = Math.min(
    50,
    Math.max(1, Number(searchParams.get("perPage") ?? String(PER_PAGE)) || PER_PAGE),
  );

  const nodes = await listAddressNodes();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const childrenCount = new Map<string, number>();
  for (const n of nodes) {
    if (!n.parentId) continue;
    childrenCount.set(n.parentId, (childrenCount.get(n.parentId) ?? 0) + 1);
  }
  // All descendants (every level below), for the toggle confirmation.
  const descendantsCount = new Map<string, number>();
  const countDescendants = (id: string): number => {
    const cached = descendantsCount.get(id);
    if (cached !== undefined) return cached;
    let total = 0;
    for (const n of nodes) {
      if (n.parentId === id) total += 1 + countDescendants(n.id);
    }
    descendantsCount.set(id, total);
    return total;
  };

  // Breadcrumb: walk up from the current parent.
  const breadcrumb: { id: string; nameBn: string; nameEn: string; level: string }[] = [];
  let cur = parentId ? byId.get(parentId) : undefined;
  while (cur) {
    breadcrumb.unshift({
      id: cur.id,
      nameBn: cur.nameBn,
      nameEn: cur.nameEn,
      level: cur.level,
    });
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }

  let children = nodes.filter((n) => n.parentId === parentId);
  if (q) {
    children = children.filter(
      (n) =>
        n.nameBn.toLowerCase().includes(q) ||
        n.nameEn.toLowerCase().includes(q) ||
        n.slug.toLowerCase().includes(q),
    );
  }
  const total = children.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const items = children
    .slice((page - 1) * perPage, page * perPage)
    .map((n) => ({
      id: n.id,
      slug: n.slug,
      nameBn: n.nameBn,
      nameEn: n.nameEn,
      level: n.level,
      isEnabled: n.isEnabled,
      childrenCount: childrenCount.get(n.id) ?? 0,
      descendantsCount: countDescendants(n.id),
    }));

  return Response.json({ items, total, page, perPage, totalPages, breadcrumb });
}

// POST /api/admin/areas { parentId?, level, nameBn, nameEn, slug? }
// Creates a child node manually. Areas are manual: after Upazila
// comes Area, created here (or through the MCP tools), never seeded.
// Validation, slug and A-Z renumbering live in src/lib/location-admin.ts.
export async function POST(request: Request) {
  const role = await currentRole();
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const session = await auth();
  let body: {
    parentId?: string | null;
    level?: string;
    nameBn?: string;
    nameEn?: string;
    slug?: string;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  try {
    const created = await createLocation(
      {
        parentId: body.parentId ?? null,
        level: body.level,
        nameBn: body.nameBn ?? "",
        nameEn: body.nameEn ?? "",
        slug: body.slug,
      },
      { type: "user", userId: session?.user?.id ?? null },
    );
    return Response.json({ ok: true, id: created.id, slug: created.slug }, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Create failed";
    const status = message === "Parent not found" || message === "Not found" ? 404 : 400;
    return Response.json({ error: message }, { status });
  }
}
