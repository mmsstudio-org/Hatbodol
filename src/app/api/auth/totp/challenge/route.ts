// HatBodol — TOTP challenge (login / sensitive-action check).
// POST /api/auth/totp/challenge { code } — signed-in user only.
// The user must already have TOTP enabled. On success the 15-minute
// window is marked and totp.verify is audit-logged.

import { auth } from "@/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  auditTotp,
  decryptTotpSecret,
  getTotpUser,
  markTotpVerified,
  verifyBackupCode,
  verifyTotpCode,
} from "@/lib/totp";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limited = await enforceRateLimit({
    bucket: "auth_check",
    request,
    userId: session.user.id,
    userLimitKey: "rate_limit_auth_user_per_hour",
    ipLimitKey: "rate_limit_auth_ip_per_hour",
    failClosed: true,
  });
  if (limited) return limited;
  let body: { code?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const code = typeof body.code === "string" ? body.code : "";
  const user = await getTotpUser(session.user.id);
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  if (!user.totpEnabled) {
    return Response.json(
      { error: "TOTP is not enabled" },
      { status: 400 },
    );
  }
  const secret = decryptTotpSecret(user);
  const okTotp = secret ? verifyTotpCode(secret, code) : false;
  // A backup code also opens the window (a lost device must not lock
  // the account out). A used backup code is refused.
  const okBackup = okTotp ? false : await verifyBackupCode(user.id, code);
  if (!okTotp && !okBackup) {
    return Response.json({ error: "Wrong code" }, { status: 400 });
  }
  await markTotpVerified(user.id);
  await auditTotp(user.id, okBackup ? "totp.backup_code_used" : "totp.verify");
  return Response.json({ ok: true });
}
