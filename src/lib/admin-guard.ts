// HatBodol — shared guard for admin route handlers.
// Returns the signed-in admin user, or a Response to return early
// (401 unauthenticated, 403 forbidden). Super Admin only when
// superOnly is true. Every admin route uses this so the role rule
// lives in one place.

import { currentRole, currentUser } from "@/auth";
import { getTotpUser } from "@/lib/totp";

export type AdminSession = {
  user: { id: string };
  role: "ADMIN" | "SUPER_ADMIN";
};

export async function adminSession(
  superOnly = false,
  opts?: { skipTotp?: boolean },
): Promise<{ ok: true; session: AdminSession } | { ok: false; response: Response }> {
  const role = await currentRole();
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return {
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (superOnly && role !== "SUPER_ADMIN") {
    return {
      ok: false,
      response: Response.json({ error: "Super Admin only" }, { status: 403 }),
    };
  }
  const user = await currentUser();
  if (!user?.id) {
    return {
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  // TOTP (Batch 2 Step 2): an admin cannot use ANY admin API until
  // TOTP is set up. The client reads needTwoFactor and sends the
  // admin to the setup screen. The 15-minute window is NOT checked
  // here: it gates sensitive actions only (Step 3), and the per-login
  // code entry is enforced by the login / onboarding / AdminShell
  // routing. Checking the window on every admin read would bounce
  // admins every 15 minutes before Step 3's retry modal exists.
  if (!opts?.skipTotp) {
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
  }
  return { ok: true, session: { user: { id: user.id }, role } };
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
