// HatBodol — TOTP status for the client.
// GET /api/auth/totp/status — signed-in user only.
// The client uses this to decide redirects and sidebar visibility:
// admins without TOTP go to setup (mandatory), required users go
// to setup, optional users get the setup prompt with Skip.
// Entering the admin panel needs NO code (13 Dec 2026): the
// 15-minute window gates sensitive actions only (settings save,
// deletes, MCP key reveal, role changes), so nothing redirects to
// the challenge any more. needsChallenge/windowValid stay as
// information for the UI. The secret is NEVER returned here.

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
  getTotpUser,
  isTotpWindowValid,
} from "@/lib/totp";

export async function GET() {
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
  // the window has expired. Nothing redirects on this any more.
  const needsChallenge = user.totpEnabled && !windowValid;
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
    windowValid,
    backupCodesRemaining,
    backupCodesTotal,
  });
}
