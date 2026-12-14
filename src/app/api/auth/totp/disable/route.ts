// HatBodol — turn TOTP off for the signed-in user.
// POST /api/auth/totp/disable — requires the fresh 15-minute TOTP
// window, so a stolen session alone cannot remove 2FA. Admins and
// Super Admins are refused server-side: their TOTP is mandatory.
// Clears the secret, the window and every backup code, and logs
// totp.disable.

import { auth } from "@/auth";
import {
  auditTotp,
  disableTotp,
  getTotpUser,
  isAdminRole,
  requireTotpWindow,
} from "@/lib/totp";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await getTotpUser(session.user.id);
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  if (!user.totpEnabled) {
    return Response.json({ error: "TOTP is not enabled" }, { status: 400 });
  }
  if (isAdminRole(user.role)) {
    return Response.json(
      { error: "admin_totp_required" },
      { status: 403 },
    );
  }
  const totp = await requireTotpWindow(session.user.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  await disableTotp(session.user.id);
  await auditTotp(session.user.id, "totp.disable");
  return Response.json({ ok: true });
}
