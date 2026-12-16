// HatBodol — admin report resolution.
// PATCH /api/admin/reports/[id]
//   { status: "ACTION_TAKEN" | "DISMISSED" | "ESCALATED",
//     actionTaken?: string }
//   Resolving (ACTION_TAKEN / DISMISSED) stamps resolvedAt and the
//   admin who resolved it, and notifies the reporter.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { notifyUser } from "@/lib/push";

const RESOLVE_STATUSES = ["ACTION_TAKEN", "DISMISSED", "ESCALATED"] as const;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.reports" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: { status?: unknown; actionTaken?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const status = body.status;
  if (
    typeof status !== "string" ||
    !(RESOLVE_STATUSES as readonly string[]).includes(status)
  ) {
    return Response.json(
      { error: "status must be ACTION_TAKEN, DISMISSED or ESCALATED" },
      { status: 400 },
    );
  }
  const actionTaken =
    typeof body.actionTaken === "string"
      ? body.actionTaken.trim().slice(0, 500)
      : "";
  const report = await db.report.findUnique({
    where: { id },
    select: { id: true, reporterId: true, listingId: true },
  });
  if (!report) {
    return Response.json({ error: "report not found" }, { status: 404 });
  }
  const r = report as { id: string; reporterId: string | null; listingId: string | null };
  const resolved = status !== "ESCALATED";
  await db.report.update({
    where: { id },
    data: {
      status: status as never,
      actionTaken: actionTaken || null,
      resolvedAt: resolved ? new Date() : null,
      resolvedById: resolved ? gate.session.user.id : null,
    },
  });
  if (resolved && r.reporterId) {
    await notifyUser({
          userId: r.reporterId,
          type: "REPORT_UPDATE",
          titleBn:
            status === "DISMISSED"
              ? "আপনার রিপোর্টটি খারিজ করা হয়েছে"
              : "আপনার রিপোর্টের ব্যবস্থা নেওয়া হয়েছে",
          titleEn:
            status === "DISMISSED"
              ? "Your report was dismissed"
              : "Action was taken on your report",
          bodyBn: actionTaken || null,
          bodyEn: actionTaken || null,
          listingId: r.listingId,
        }).catch(() => undefined);
  }
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "report.resolve",
      entityType: "Report",
      entityId: id,
      details: { status, actionTaken: actionTaken || null },
    },
  });
  return Response.json({ ok: true, status });
}
