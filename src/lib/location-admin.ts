// HatBadal — location admin service. One implementation shared by
// the admin REST API and the MCP tools, so both paths validate,
// renumber (A-Z) and audit exactly the same way.
// Hierarchy: Division > District > Upazila > Area (manual).
// Post offices are NOT a level.

import db from "@/lib/db";
import {
  isEffectivelyEnabled,
  listAddressNodes,
  type AddressNodeFlat,
} from "@/lib/addresses";

export type LocationActor =
  | { type: "user"; userId: string | null }
  | { type: "mcp"; keyName: string };

const CHILD_LEVEL: Record<string, string> = {
  DIVISION: "DISTRICT",
  DISTRICT: "UPAZILA",
  UPAZILA: "AREA",
  AREA: "SUB_AREA",
};

export const LOCATION_LEVELS = [
  "DIVISION",
  "DISTRICT",
  "UPAZILA",
  "AREA",
  "SUB_AREA",
] as const;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "area";
}

/** All descendants of a node (every level below), counted in memory. */
export function countDescendants(
  id: string,
  nodes: { id: string; parentId: string | null }[],
): number {
  const children = nodes.filter((n) => n.parentId === id);
  let total = children.length;
  for (const c of children) total += countDescendants(c.id, nodes);
  return total;
}

async function renumberSiblings(parentId: string | null) {
  const siblings = await db.addressNode.findMany({
    where: { parentId },
    orderBy: [{ nameEn: "asc" }],
    select: { id: true },
  });
  for (let i = 0; i < siblings.length; i++) {
    await db.addressNode.update({
      where: { id: siblings[i].id },
      data: { sortOrder: i },
    });
  }
}

async function audit(
  actor: LocationActor,
  action: string,
  entityId: string,
  details: Record<string, unknown>,
) {
  await db.auditLog.create({
    data: {
      actorId: actor.type === "user" ? actor.userId : null,
      action,
      entityType: "AddressNode",
      entityId,
      details: {
        ...details,
        ...(actor.type === "mcp" ? { mcpKey: actor.keyName } : {}),
      },
    },
  });
}

export interface CreateLocationInput {
  parentId?: string | null;
  level?: string;
  nameBn: string;
  nameEn: string;
  slug?: string;
}

export async function createLocation(input: CreateLocationInput, actor: LocationActor) {
  const parentId = input.parentId ?? null;
  const nameBn = input.nameBn.trim();
  const nameEn = input.nameEn.trim();
  if (!nameBn || !nameEn) throw new Error("nameBn and nameEn are required");
  let level = input.level;
  if (parentId === null) {
    if (level && level !== "DIVISION") {
      throw new Error("Top-level nodes must be DIVISION");
    }
    level = "DIVISION";
  } else {
    const parent = await db.addressNode.findUnique({
      where: { id: parentId },
      select: { level: true },
    });
    if (!parent) throw new Error("Parent not found");
    const expected = CHILD_LEVEL[parent.level];
    if (!expected) throw new Error("This level cannot have children");
    if (level && level !== expected) {
      throw new Error(`Child of ${parent.level} must be ${expected}`);
    }
    level = expected;
  }
  let slug = (input.slug ?? "").trim() || slugify(nameEn);
  const clash = await db.addressNode.findUnique({ where: { slug } });
  if (clash) slug = `${slug}-${Date.now().toString(36)}`;
  const created = await db.addressNode.create({
    data: {
      level: level as "DIVISION" | "DISTRICT" | "UPAZILA" | "AREA" | "SUB_AREA",
      nameBn,
      nameEn,
      slug,
      parentId,
      sortOrder: 0,
    },
  });
  await renumberSiblings(parentId);
  await audit(actor, "area.create", (created as { id: string }).id, {
    level,
    nameBn,
    nameEn,
    slug,
    parentId,
  });
  return { id: (created as { id: string }).id, slug, level };
}

export async function updateLocation(
  id: string,
  patch: { isEnabled?: boolean; nameBn?: string; nameEn?: string },
  actor: LocationActor,
) {
  const data: { isEnabled?: boolean; nameBn?: string; nameEn?: string } = {};
  if (typeof patch.isEnabled === "boolean") data.isEnabled = patch.isEnabled;
  if (typeof patch.nameBn === "string" && patch.nameBn.trim()) {
    data.nameBn = patch.nameBn.trim();
  }
  if (typeof patch.nameEn === "string" && patch.nameEn.trim()) {
    data.nameEn = patch.nameEn.trim();
  }
  if (Object.keys(data).length === 0) throw new Error("Nothing to update");
  const node = await db.addressNode.findUnique({ where: { id } });
  if (!node) throw new Error("Not found");
  const nodes = await listAddressNodes();
  const descendants = countDescendants(id, nodes);
  const updated = await db.addressNode.update({ where: { id }, data });
  const enabledAncestorIds: string[] = [];
  if (data.isEnabled === true) {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    let parentId = node.parentId;
    while (parentId) {
      const parent = byId.get(parentId);
      if (!parent) break;
      if (!parent.isEnabled) enabledAncestorIds.push(parent.id);
      parentId = parent.parentId;
    }
    if (enabledAncestorIds.length > 0) {
      await db.addressNode.updateMany({
        where: { id: { in: enabledAncestorIds } },
        data: { isEnabled: true },
      });
    }
  }
  if (data.nameEn) await renumberSiblings(node.parentId);
  const action =
    data.isEnabled === undefined
      ? "area.edit"
      : data.isEnabled
        ? "area.enable"
        : "area.disable";
  await audit(actor, action, id, {
    ...data,
    descendants,
    ...(enabledAncestorIds.length > 0 ? { enabledAncestorIds } : {}),
  });
  return {
    id: (updated as { id: string }).id,
    isEnabled: (updated as { isEnabled: boolean }).isEnabled,
    descendants,
  };
}

export async function deleteLocation(id: string, force: boolean, actor: LocationActor) {
  const node = await db.addressNode.findUnique({ where: { id } });
  if (!node) throw new Error("Not found");
  const nodes = await listAddressNodes();
  const descendants = countDescendants(id, nodes);
  if (descendants > 0 && !force) {
    const error = new Error("Has children") as Error & { childrenCount: number };
    error.childrenCount = descendants;
    throw error;
  }
  const collect = (nid: string, acc: string[]): string[] => {
    acc.push(nid);
    for (const n of nodes) {
      if (n.parentId === nid) collect(n.id, acc);
    }
    return acc;
  };
  const ids = force ? collect(id, []) : [id];
  await db.addressNode.deleteMany({ where: { id: { in: ids } } });
  await audit(actor, "area.delete", id, { force, deletedCount: ids.length });
  return { deletedCount: ids.length };
}

/** Children of a node with counts, for the MCP list tool and the
 *  admin panel. includeDisabled=false returns only effectively
 *  enabled nodes. */
export async function listLocationChildren(
  parentId: string | null,
  includeDisabled: boolean,
): Promise<
  (AddressNodeFlat & {
    effectivelyEnabled: boolean;
    childrenCount: number;
    descendantsCount: number;
  })[]
> {
  const nodes = await listAddressNodes();
  const childrenCount = new Map<string, number>();
  for (const n of nodes) {
    if (n.parentId) childrenCount.set(n.parentId, (childrenCount.get(n.parentId) ?? 0) + 1);
  }
  const descendants = new Map<string, number>();
  const count = (nid: string): number => {
    const cached = descendants.get(nid);
    if (cached !== undefined) return cached;
    let total = 0;
    for (const n of nodes) {
      if (n.parentId === nid) total += 1 + count(n.id);
    }
    descendants.set(nid, total);
    return total;
  };
  return nodes
    .filter((n) => n.parentId === parentId)
    .filter((n) => includeDisabled || isEffectivelyEnabled(n.id, nodes))
    .map((n) => ({
      ...n,
      effectivelyEnabled: isEffectivelyEnabled(n.id, nodes),
      childrenCount: childrenCount.get(n.id) ?? 0,
      descendantsCount: count(n.id),
    }));
}
