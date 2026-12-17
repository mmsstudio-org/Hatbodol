// HatBadal — admin action on a phone_misuse report.
// POST /api/admin/reports/[id]/unbind-phone — Super Admin only.
// Unbinds the reported user's phone (reuse removeUserPhone) and
// resolves the report with that action noted.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { removeUserPhone } from "@/lib/phone";
import { requireTotpWindow } from "@/lib/totp";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const report = await db.report.findUnique({
    where: { id },
    select: { id: true, targetUserId: true, reason: true },
  });
  if (!report) {
    return Response.json({ error: "report not found" }, { status: 404 });
  }
  const r = report as { id: string; targetUserId: string | null; reason: string };
  if (!r.targetUserId) {
    return Response.json(
      { error: "this report has no reported user" },
      { status: 400 },
    );
  }
  // Unbinding a user's phone destroys their data: needs the 2FA
  // window (Batch 2 Step 3), same as the direct unbind endpoint.
  const totp = await requireTotpWindow(gate.session.user.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  try {
    await removeUserPhone(gate.session.user.id, r.targetUserId);
  } catch (e) {
    if ((e as Error).message === "no_phone") {
      return Response.json(
        { error: "reported user has no phone number" },
        { status: 404 },
      );
    }
    throw e;
  }
  await db.report.update({
    where: { id },
    data: {
      status: "ACTION_TAKEN",
      actionTaken: "phone removed",
      resolvedAt: new Date(),
      resolvedById: gate.session.user.id,
    },
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "report.phone.unbind",
      entityType: "Report",
      entityId: id,
      details: { targetUserId: r.targetUserId },
    },
  });
  return Response.json({ ok: true });
}
