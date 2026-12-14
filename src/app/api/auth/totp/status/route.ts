// HatBodol — TOTP status for the client.
// GET /api/auth/totp/status — signed-in user only.
// The client uses this to decide redirects and sidebar visibility:
// admins without TOTP go to setup (mandatory), required users go
// to setup, optional users get the setup prompt with Skip.
// Login 2FA (14 Dec 2026): an enrolled user must pass the
// challenge once per login session (needsLoginChallenge) before
// using the site; the 15-minute window still gates sensitive
// actions. The secret is NEVER returned here.

import { auth } from "@/auth";
import type { AppRole } from "@/lib/permissions";
import { getAdminAccess } from "@/lib/roles";
import {
  isTotpForUsersEnabled,
  isTotpForUsersRequired,
} from "@/lib/site-settings";
import {
  countBackupCodes,
  countUnusedBackupCodes,
  getLoginTotpState,
  getTotpUser,
  isTotpWindowValid,
  sessionTokenFromCookieHeader,
} from "@/lib/totp";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await getTotpUser(session.user.id);
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  const role = user.role as AppRole;
  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";
  const access = await getAdminAccess(user.id, role);
  const usersEnabled = await isTotpForUsersEnabled();
  const usersRequired = await isTotpForUsersRequired();
  const windowValid = user.totpEnabled
    ? await isTotpWindowValid(user.id)
    : false;
  // Admins always need TOTP. Users need it only when the admin
  // turned it on AND marked it required.
  const needsSetup = isAdmin
    ? !user.totpEnabled
    : usersEnabled && usersRequired && !user.totpEnabled;
  // Anyone who can open the panel (including a dynamic-role grant)
  // must finish setup before the panel renders; AdminShell uses
  // this, login routing uses needsSetup above.
  const panelNeedsSetup = access.canPanel && !user.totpEnabled;
  // Information only: a sensitive action will ask for a code when
  // the window has expired.
  const needsChallenge = user.totpEnabled && !windowValid;
  const login = await getLoginTotpState(
    user.id,
    sessionTokenFromCookieHeader(request.headers.get("cookie")),
  );
  const backupCodesRemaining = user.totpEnabled
    ? await countUnusedBackupCodes(user.id)
    : 0;
  const backupCodesTotal = user.totpEnabled
    ? await countBackupCodes(user.id)
    : 0;
  return Response.json({
    totpEnabled: user.totpEnabled,
    usersEnabled,
    usersRequired,
    isAdmin,
    isSuperAdmin: access.isSuperAdmin,
    canPanel: access.canPanel,
    permissions: access.permissions,
    needsSetup,
    panelNeedsSetup,
    needsChallenge,
    needsLoginChallenge: login.needsLoginChallenge,
    loginVerified: login.sessionVerified,
    windowValid,
    backupCodesRemaining,
    backupCodesTotal,
  });
}
