// HatBodol — env-configured Super Admin (server only).
//
// SUPER_ADMIN_EMAIL in the server environment names the one
// account that is always Super Admin. Signing in with Google
// using that (verified) email promotes the account; nobody can
// demote, suspend or delete it from the admin panel, the API,
// MCP or self-service. Changing who it is means changing the
// env value and redeploying. Other Super Admins are unaffected:
// they can still be promoted and demoted as before.
//
// The email itself never leaves the server. UI payloads carry
// only the boolean isEnvSuperAdmin where a control must disable.

import db from "@/lib/db";

function normalize(email: string | null | undefined): string | null {
  const clean = email?.trim().toLowerCase();
  return clean ? clean : null;
}

/** The configured env Super Admin email, normalized, or null. */
export function envSuperAdminEmail(): string | null {
  return normalize(process.env.SUPER_ADMIN_EMAIL);
}

let warnedUnset = false;

/** True when this email is the env Super Admin. */
export function isEnvSuperAdminEmail(
  email: string | null | undefined,
): boolean {
  const configured = envSuperAdminEmail();
  if (!configured) {
    if (!warnedUnset) {
      warnedUnset = true;
      console.warn(
        "[hatbodol] SUPER_ADMIN_EMAIL is not set: no account is " +
          "auto-promoted to Super Admin on sign-in. Set it in the " +
          "server environment (see .env.example) and restart.",
      );
    }
    return false;
  }
  return normalize(email) === configured;
}

/**
 * On Google sign-in (new or returning): if the verified email
 * matches SUPER_ADMIN_EMAIL, make sure the account is Super
 * Admin and not suspended. No-op for everyone else, and no-op
 * when the env value is unset. Existing Super Admins are never
 * touched here.
 */
export async function ensureEnvSuperAdmin(input: {
  userId: string;
  email: string | null | undefined;
  emailVerified: boolean;
}): Promise<void> {
  if (!input.emailVerified) return;
  if (!isEnvSuperAdminEmail(input.email)) return;
  const user = (await db.user.findUnique({
    where: { id: input.userId },
    select: { role: true, suspended: true },
  })) as { role: string; suspended: boolean } | null;
  if (!user) return;
  if (user.role === "SUPER_ADMIN" && !user.suspended) return;
  await db.user.update({
    where: { id: input.userId },
    data: {
      role: "SUPER_ADMIN",
      suspended: false,
      suspendedReason: null,
      suspendedAt: null,
      suspendedById: null,
    },
  });
  await db.auditLog
    .create({
      data: {
        actorId: input.userId,
        action: "user.role.env_super_admin",
        entityType: "User",
        entityId: input.userId,
        details: { role: "SUPER_ADMIN", source: "SUPER_ADMIN_EMAIL" },
      },
    })
    .catch(() => undefined);
}
