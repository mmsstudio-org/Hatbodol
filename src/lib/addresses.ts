// HatBodol — address availability.
// Hierarchy: Division > District > Upazila/Thana > Area > Sub-area.
// If a parent is toggled OFF, every address under it is inaccessible,
// even if the child itself is enabled. Availability is computed here
// by walking ancestors, never from a static list.

import db from "@/lib/db";

export interface AddressNodeFlat {
  id: string;
  parentId: string | null;
  level: string;
  nameBn: string;
  nameEn: string;
  slug: string;
  sortOrder: number;
  isEnabled: boolean;
}

/** All address nodes, in tree order. Cached by the caller where needed. */
export async function listAddressNodes(): Promise<AddressNodeFlat[]> {
  const rows = await db.addressNode.findMany({
    orderBy: [{ level: "asc" }, { sortOrder: "asc" }, { nameBn: "asc" }],
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return rows.map((r: any) => ({
    id: r.id,
    parentId: r.parentId,
    level: r.level,
    nameBn: r.nameBn,
    nameEn: r.nameEn,
    slug: r.slug,
    sortOrder: r.sortOrder,
    isEnabled: r.isEnabled,
  }));
}

/** Effective availability: the node and every ancestor must be enabled. */
export function isEffectivelyEnabled(
  nodeId: string,
  nodes: AddressNodeFlat[],
): boolean {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let cur = byId.get(nodeId);
  while (cur) {
    if (!cur.isEnabled) return false;
    if (!cur.parentId) return true;
    cur = byId.get(cur.parentId);
  }
  return false;
}

/** Only effectively-enabled nodes, for the public area pickers. */
export async function listAvailableAddresses(): Promise<AddressNodeFlat[]> {
  const nodes = await listAddressNodes();
  return nodes.filter((n) => isEffectivelyEnabled(n.id, nodes));
}

/** Children of a node, for the cascading Division > District > Upazila
 *  > Area picker. Pass null for top-level (Divisions). */
export async function listAddressChildren(
  parentId: string | null,
): Promise<AddressNodeFlat[]> {
  const nodes = await listAvailableAddresses();
  return nodes.filter((n) => n.parentId === parentId);
}
