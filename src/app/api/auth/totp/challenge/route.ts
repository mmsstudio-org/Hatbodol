// HatBodol — TOTP challenge (login / sensitive-action check).
// POST /api/auth/totp/challenge { code } — signed-in user only.
// The user must already have TOTP enabled. On success the 15-minute
// window is marked and totp.verify is audit-logged.

import { auth } from "@/auth";
import {
  auditTotp,
  decryptTotpSecret,
  getTotpUser,
  markTotpVerified,
  verifyTotpCode,
} from "@/lib/totp";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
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
  if (!secret || !verifyTotpCode(secret, code)) {
    return Response.json({ error: "Wrong code" }, { status: 400 });
  }
  await markTotpVerified(user.id);
  await auditTotp(user.id, "totp.verify");
  return Response.json({ ok: true });
}
