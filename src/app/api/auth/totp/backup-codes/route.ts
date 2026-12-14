// HatBodol — TOTP backup (recovery) codes.
// GET  /api/auth/totp/backup-codes
//      { remaining, total } — counts only, no codes.
// GET  /api/auth/totp/backup-codes?view=1
//      { codes: [{ code, used }], viewable } — plain codes, ONLY
//      inside the fresh 15-minute TOTP window. Legacy hashed-only
//      codes come back with code: null and viewable: false until
//      the user rotates. Viewing is audit-logged.
// POST /api/auth/totp/backup-codes
//      Generate codes. Only when none exist yet. Inside the TOTP
//      window. Returns the plain list.
// POST /api/auth/totp/backup-codes { rotate: true, confirm: true }
//      Replace ALL codes (old ones stop working immediately).
//      Inside the TOTP window, explicit confirm required.
//      Audit-logged as a rotation.

import { auth } from "@/auth";
import {
  auditTotp,
  countBackupCodes,
  countUnusedBackupCodes,
  getTotpUser,
  listBackupCodes,
  regenerateBackupCodes,
  requireTotpWindow,
} from "@/lib/totp";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const view = new URL(request.url).searchParams.get("view") === "1";
  if (!view) {
    const [remaining, total] = await Promise.all([
      countUnusedBackupCodes(session.user.id),
      countBackupCodes(session.user.id),
    ]);
    return Response.json({ remaining, total });
  }
  const user = await getTotpUser(session.user.id);
  if (!user?.totpEnabled) {
    return Response.json({ error: "TOTP is not enabled" }, { status: 400 });
  }
  const totp = await requireTotpWindow(session.user.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const codes = await listBackupCodes(session.user.id);
  await auditTotp(session.user.id, "totp.backup_codes_view", {
    count: codes.length,
  });
  return Response.json({
    codes,
    viewable: codes.length > 0 && codes.every((c) => c.code !== null),
  });
}

export async function POST(request: Request) {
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
  let body: { rotate?: unknown; confirm?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }
  const existing = await countBackupCodes(session.user.id);
  const rotate = body.rotate === true;
  if (existing > 0 && !rotate) {
    return Response.json(
      {
        error:
          "Backup codes already exist. View them, or rotate to replace them.",
        code: "codes_exist",
      },
      { status: 409 },
    );
  }
  if (rotate && body.confirm !== true) {
    return Response.json(
      { error: "Rotation needs explicit confirmation", code: "confirm_required" },
      { status: 400 },
    );
  }
  const totp = await requireTotpWindow(session.user.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const codes = await regenerateBackupCodes(session.user.id);
  await auditTotp(
    session.user.id,
    rotate ? "totp.backup_codes_rotate" : "totp.backup_codes_generate",
    { count: codes.length },
  );
  return Response.json({
    ok: true,
    codes: codes.map((code) => ({ code, used: false })),
    viewable: true,
  });
}
