// HatBodol — Super Admin resets a user's TOTP 2FA (lost phone).
// Clears secret, backup codes and session verification stamps.
// Cannot target self or the env Super Admin.
import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { requireTotpWindow } from "@/lib/totp";
import { isEnvSuperAdminEmail } from "@/lib/super-admin";
import { notifyUser } from "@/lib/push";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const admin = gate.session.user;
  const totp = await requireTotpWindow(admin.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const { id } = await params;
  if (id === admin.id) {
    return Response.json({ error: "cannot reset your own 2FA here" }, { status: 400 });
  }
  const target = await db.user.findUnique({
    where: { id }, select: { id: true, email: true, totpEnabled: true },
  }) as { id: string; email: string | null; totpEnabled: boolean } | null;
  if (!target) return Response.json({ error: "user not found" }, { status: 404 });
  if (isEnvSuperAdminEmail(target.email)) {
    return Response.json({ error: "env super admin 2FA cannot be reset" }, { status: 403 });
  }
  if (!target.totpEnabled) {
    return Response.json({ error: "2FA is not enabled for this user" }, { status: 400 });
  }
  await db.$transaction([
    db.user.update({ where: { id }, data: {
      totpSecret: null, totpEnabled: false, totpVerifiedAt: null,
    } }),
    db.totpBackupCode.deleteMany({ where: { userId: id } }),
    db.twoFactorCheck.deleteMany({ where: { userId: id } }),
    db.session.updateMany({ where: { userId: id }, data: { totpVerifiedAt: null } }),
    db.auditLog.create({ data: {
      actorId: admin.id, action: "user.totp_reset",
      entityType: "User", entityId: id, details: {},
    } }),
  ]);
  await notifyUser({
    userId: id, type: "SYSTEM_NOTICE",
    titleBn: "আপনার দুই ধাপের যাচাইকরণ রিসেট করা হয়েছে",
    titleEn: "Your two-factor authentication was reset",
    bodyBn: "অ্যাডমিন আপনার 2FA রিসেট করেছেন। প্রোফাইল থেকে আবার চালু করুন।",
    bodyEn: "An admin reset your 2FA. Turn it on again from your profile.",
  }).catch(() => undefined);
  return Response.json({ ok: true });
}
