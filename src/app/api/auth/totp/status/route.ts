// HatBodol — TOTP status for the client.
// GET /api/auth/totp/status — signed-in user only.
// The client uses this to decide redirects: admins without TOTP go
// to setup, admins with TOTP but an expired window go to the
// challenge, required users go to setup, optional users get the
// setup prompt with Skip. The secret is NEVER returned here.

import { auth } from "@/auth";
import {
  isTotpForUsersEnabled,
  isTotpForUsersRequired,
} from "@/lib/site-settings";
import { getTotpUser, isTotpWindowValid } from "@/lib/totp";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await getTotpUser(session.user.id);
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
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
  // A code is needed at login before /admin, and again whenever a
  // sensitive action finds the 15-minute window expired.
  const needsChallenge = user.totpEnabled && !windowValid;
  return Response.json({
    totpEnabled: user.totpEnabled,
    usersEnabled,
    usersRequired,
    isAdmin,
    needsSetup,
    needsChallenge,
    windowValid,
  });
}
