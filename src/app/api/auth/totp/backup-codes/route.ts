// HatBodol — TOTP backup (recovery) codes.
// GET  /api/auth/totp/backup-codes  { remaining } — how many unused
//      codes the signed-in user has (0 = regenerate).
// POST /api/auth/totp/backup-codes  { codes: string[] } — replace all
//      codes and return the plain list ONCE. Requires the fresh
//      15-minute TOTP window, so only the real account holder can
//      mint new codes. Plain codes are never stored or logged.

import { auth } from "@/auth";
import {
  auditTotp,
  getTotpUser,
  regenerateBackupCodes,
  requireTotpWindow,
  countUnusedBackupCodes,
} from "@/lib/totp";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const remaining = await countUnusedBackupCodes(session.user.id);
  return Response.json({ remaining });
}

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
  const totp = await requireTotpWindow(session.user.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const codes = await regenerateBackupCodes(session.user.id);
  await auditTotp(session.user.id, "totp.backup_codes_regenerate", {
    count: codes.length,
  });
  return Response.json({ ok: true, codes });
}
