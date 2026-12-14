// HatBodol — shared guard for admin route handlers.
// Returns the signed-in panel user, or a Response to return early
// (401 unauthenticated, 403 forbidden). Every admin route uses this
// so the access rule lives in one place.
//
// Access (fix batch 4): the panel opens for ADMIN / SUPER_ADMIN and
// for a plain user whose dynamic role grants a permission. Routes
// pass the permission their section needs; Documentation and Site
// Settings therefore stay Super Admin only until a role grants
// them. superOnly routes (MCP Keys, role management, phone unbind)
// can never be granted by a dynamic role.
//
// TOTP: setup is mandatory for everyone who can open the panel —
// until it is done, admin APIs answer 403 needTwoFactor +
// totpSetupRequired and the shell sends the user to setup.
// Login 2FA (14 Dec 2026): an enrolled user must also pass the
// challenge once per login session; until then admin APIs answer
// 403 needLoginTwoFactor (the proxy gates every other API too).
// The 15-minute window gates sensitive actions only through
// sensitiveGate() below / requireTotpWindow in src/lib/totp.ts.

import { cookies } from "next/headers";
import { currentRole, currentUser } from "@/auth";
import type { AppRole, PermissionKey } from "@/lib/permissions";
import { getAdminAccess } from "@/lib/roles";
import {
  getLoginTotpState,
  getTotpUser,
  requireTotpWindow,
  sessionTokenFromCookieHeader,
} from "@/lib/totp";

export type AdminSession = {
  user: { id: string };
  role: AppRole;
  /** Effective permission keys (primary role + dynamic grants). */
  permissions: string[];
  isSuperAdmin: boolean;
};

export interface AdminGuardOptions {
  /** Super Admin only; never grantable by a dynamic role. */
  superOnly?: boolean;
  /** Section permission(s); any one of them opens the route. */
  permission?: PermissionKey | PermissionKey[];
  /** Skip the mandatory-TOTP-setup gate (rare; setup routes). */
  skipTotp?: boolean;
}

export async function adminSession(
  arg?: boolean | AdminGuardOptions,
): Promise<
  { ok: true; session: AdminSession } | { ok: false; response: Response }
> {
  const opts: AdminGuardOptions =
    typeof arg === "boolean" ? { superOnly: arg } : (arg ?? {});
  const user = await currentUser();
  const role = await currentRole();
  if (!user?.id || !role) {
    return {
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  const access = await getAdminAccess(user.id, role);
  if (opts.superOnly && !access.isSuperAdmin) {
    return {
      ok: false,
      response: Response.json({ error: "Super Admin only" }, { status: 403 }),
    };
  }
  if (opts.permission) {
    const wanted = Array.isArray(opts.permission)
      ? opts.permission
      : [opts.permission];
    if (!wanted.some((p) => access.permissions.includes(p))) {
      return {
        ok: false,
        response: Response.json({ error: "Forbidden" }, { status: 403 }),
      };
    }
  } else if (!opts.superOnly && !access.canPanel) {
    return {
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  // Mandatory TOTP setup for everyone who can open the panel. The
  // client reads totpSetupRequired and sends the user to the setup
  // screen; no admin API works before that.
  if (!opts.skipTotp) {
    const totpUser = await getTotpUser(user.id);
    if (!totpUser?.totpEnabled) {
      return {
        ok: false,
        response: Response.json(
          {
            error: "TOTP setup required",
            needTwoFactor: true,
            totpSetupRequired: true,
          },
          { status: 403 },
        ),
      };
    }
    const cookieHeader = (await cookies()).toString();
    const login = await getLoginTotpState(
      user.id,
      sessionTokenFromCookieHeader(cookieHeader),
    );
    if (login.needsLoginChallenge) {
      return {
        ok: false,
        response: Response.json(
          {
            error: "Login verification required",
            needTwoFactor: true,
            needLoginTwoFactor: true,
          },
          { status: 403 },
        ),
      };
    }
  }
  return {
    ok: true,
    session: {
      user: { id: user.id },
      role,
      permissions: access.permissions,
      isSuperAdmin: access.isSuperAdmin,
    },
  };
}

/** Sensitive-action gate: null when the 15-minute TOTP window is
 *  open, otherwise a 403 needTwoFactor response. The client shows
 *  the TOTP modal and retries the same request after a correct
 *  code. Used by settings save, deletes, MCP key reveal and role
 *  changes — never for panel entry or general admin work. */
export async function sensitiveGate(
  userId: string,
): Promise<Response | null> {
  const totp = await requireTotpWindow(userId);
  if (totp.ok) return null;
  return Response.json(
    { error: "TOTP verification required", needTwoFactor: true },
    { status: 403 },
  );
}

/** Parse ?page=&perPage= the same way on every admin list route. */
export function pageParams(
  request: Request,
  defaultPerPage = 10,
  maxPerPage = 50,
): { page: number; perPage: number } {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const perPage = Math.min(
    maxPerPage,
    Math.max(1, Number(searchParams.get("perPage") ?? String(defaultPerPage)) || defaultPerPage),
  );
  return { page, perPage };
}
