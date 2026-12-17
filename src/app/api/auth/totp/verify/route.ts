// HatBadal — TOTP verify (first-time setup).
// POST /api/auth/totp/verify { code } — signed-in user only.
// Checks the code against the stored (encrypted) secret. On success
// TOTP is enabled, the 15-minute window is marked, and both
// totp.enable and totp.verify are audit-logged.

import { auth } from "@/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  auditTotp,
  decryptTotpSecret,
  enableTotp,
  getTotpUser,
  markSessionTotpVerified,
  markTotpVerified,
  sessionTokenFromCookieHeader,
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
  const secret = decryptTotpSecret(user);
  if (!secret) {
    return Response.json(
      { error: "Run setup first" },
      { status: 400 },
    );
  }
  if (!verifyTotpCode(secret, code)) {
    return Response.json({ error: "Wrong code" }, { status: 400 });
  }
  await enableTotp(user.id);
  await markTotpVerified(user.id);
  // Setup right after login counts as this session's login check,
  // so the user is not challenged again immediately.
  await markSessionTotpVerified(
    user.id,
    sessionTokenFromCookieHeader(request.headers.get("cookie")),
  );
  await auditTotp(user.id, "totp.enable");
  await auditTotp(user.id, "totp.verify");
  return Response.json({ ok: true });
}
