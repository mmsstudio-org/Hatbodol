// HatBodol — dynamic roles (RBAC).
// The Super Admin manages roles at /admin/roles (fix batch 4):
// create a role, toggle its permissions, assign it to users. The
// user's primary Role (USER / ADMIN / SUPER_ADMIN) still applies;
// dynamic roles only add permissions. Documentation and Site
// Settings CAN be granted by a dynamic role (13 Dec 2026); without
// a grant they stay Super Admin only. Role management itself and
// MCP Keys are never grantable.

import db from "@/lib/db";
import {
  PERMISSIONS,
  PERMISSION_LABELS,
  effectivePermissions,
  hasPermission,
  type AppRole,
  type PermissionKey,
} from "@/lib/permissions";

/** Permission keys granted to a user through dynamic roles. */
export async function getUserDynamicPermissions(
  userId: string,
): Promise<string[]> {
  const rows = await db.userRole.findMany({
    where: { userId },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  const keys = new Set<string>();
  for (const row of rows as unknown as Array<{
    role: {
      permissions: Array<{ permission: { key: string } }>;
    };
  }>) {
    for (const rp of row.role.permissions) {
      keys.add(rp.permission.key);
    }
  }
  return [...keys];
}

/** Full permission check: primary role + dynamic roles. */
export async function userHasPermission(
  userId: string,
  role: AppRole | null,
  permission: PermissionKey,
): Promise<boolean> {
  const extra = await getUserDynamicPermissions(userId);
  return hasPermission(role, permission, extra);
}

export interface AdminAccess {
  /** Effective permission keys (primary role + dynamic grants). */
  permissions: string[];
  /** May open the admin panel at all. */
  canPanel: boolean;
  isSuperAdmin: boolean;
}

/** Everything the guard / shell needs to know about one user's
 *  admin access, in one DB round trip. */
export async function getAdminAccess(
  userId: string,
  role: AppRole | null,
): Promise<AdminAccess> {
  const extra =
    role === "SUPER_ADMIN" ? [] : await getUserDynamicPermissions(userId);
  const permissions = effectivePermissions(role, extra);
  return {
    permissions,
    canPanel: permissions.length > 0,
    isSuperAdmin: role === "SUPER_ADMIN",
  };
}

/** Make sure a Permission row exists for every key in PERMISSIONS,
 *  so a newly added key (e.g. documentation.view) can be granted
 *  before the next seed run. Labels refresh from PERMISSION_LABELS. */
export async function ensurePermissionRows(): Promise<
  Record<string, string>
> {
  const ids: Record<string, string> = {};
  for (const key of PERMISSIONS) {
    const [labelBn, labelEn] = PERMISSION_LABELS[key];
    const row = await db.permission.upsert({
      where: { key },
      update: { labelBn, labelEn },
      create: { key, labelBn, labelEn },
    });
    ids[key] = row.id;
  }
  return ids;
}

/** All dynamic roles with permission keys and assigned-user counts,
 *  for the role management screen (Super Admin only). */
export async function listDynamicRoles() {
  const roles = await db.dynamicRole.findMany({
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: true } },
    },
    orderBy: [{ isSystem: "desc" }, { key: "asc" }],
  });
  return (
    roles as unknown as Array<{
      id: string;
      key: string;
      labelBn: string;
      labelEn: string;
      isSystem: boolean;
      permissions: Array<{ permission: { key: string } }>;
      _count: { users: number };
    }>
  ).map((r) => ({
    id: r.id,
    key: r.key,
    labelBn: r.labelBn,
    labelEn: r.labelEn,
    isSystem: r.isSystem,
    permissions: r.permissions.map((p) => p.permission.key),
    userCount: r._count.users,
  }));
}

/** Validate a permission-key list from a request body. Returns the
 *  clean list, or null when anything is not a known key. */
export function cleanPermissionKeys(input: unknown): string[] | null {
  if (!Array.isArray(input)) return null;
  const keys: string[] = [];
  for (const item of input) {
    if (typeof item !== "string") return null;
    if (!(PERMISSIONS as readonly string[]).includes(item)) return null;
    if (!keys.includes(item)) keys.push(item);
  }
  return keys;
}
