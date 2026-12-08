// HatBodol — dynamic roles (RBAC).
// Super Admin manages roles: create a role, tick its permissions,
// assign it to a user. The user's primary Role (USER / ADMIN /
// SUPER_ADMIN) still applies; dynamic roles only add permissions.
// Site Settings can never be granted by a dynamic role.

import db from "@/lib/db";
import {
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

/** All dynamic roles, with their permission keys, for the role
 *  management screen (Super Admin only). */
export async function listDynamicRoles() {
  const roles = await db.dynamicRole.findMany({
    include: { permissions: { include: { permission: true } } },
    orderBy: { key: "asc" },
  });
  return roles;
}
