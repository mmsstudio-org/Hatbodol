// HatBodol — admin action on a listing report.
// POST /api/admin/reports/[id]/hide-listing — Admin / Super Admin.
// Hides the reported listing (status HIDDEN) and resolves the report
// with that action noted.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { notifyUser } from "@/lib/push";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.reports" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const report = await db.report.findUnique({
    where: { id },
    select: { id: true, listingId: true, reporterId: true },
  });
  if (!report) {
    return Response.json({ error: "report not found" }, { status: 404 });
  }
  const r = report as { id: string; listingId: string | null; reporterId: string };
  if (!r.listingId) {
    return Response.json(
      { error: "this report has no listing" },
      { status: 400 },
    );
  }
  await db.listing.update({
    where: { id: r.listingId },
    data: { status: "HIDDEN" },
  });
  await db.report.update({
    where: { id },
    data: {
      status: "ACTION_TAKEN",
      actionTaken: "listing hidden",
      resolvedAt: new Date(),
      resolvedById: gate.session.user.id,
    },
  });
  if (r.reporterId) await notifyUser({
    userId: r.reporterId,
    type: "REPORT_UPDATE",
    titleBn: "আপনার রিপোর্টের ব্যবস্থা নেওয়া হয়েছে",
    titleEn: "Action was taken on your report",
    bodyBn: "রিপোর্ট করা লিস্টিংটি লুকানো হয়েছে।",
    bodyEn: "The reported listing has been hidden.",
    listingId: r.listingId,
  }).catch(() => undefined);
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "listing.hide",
      entityType: "Listing",
      entityId: r.listingId,
      details: { via: "report", reportId: id },
    },
  });
  return Response.json({ ok: true });
}
