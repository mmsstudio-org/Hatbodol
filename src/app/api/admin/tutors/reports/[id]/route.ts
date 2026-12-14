// Admin tutor report handling: resolve, dismiss, suspend tutor.
import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { suspendTutor } from "@/lib/tutor-decisions";
import { auditTutor } from "@/lib/tutors";

export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  const { id } = await props.params;
  const body = (await request.json().catch(() => ({}))) as {
    action?: string;
    reason?: string;
  };
  const report = await db.report.findUnique({
    where: { id },
    select: { id: true, tutorProfileId: true, status: true },
  });
  const r = report as { tutorProfileId: string | null } | null;
  if (!r?.tutorProfileId)
    return Response.json({ error: "Report not found" }, { status: 404 });
  if (body.action === "suspend") {
    const result = await suspendTutor(
      r.tutorProfileId,
      (body.reason ?? "").trim() || "Suspended after report review",
      gate.session.user.id,
      "admin",
    );
    if (!result.ok)
      return Response.json({ error: result.error }, { status: 400 });
  }
  const status =
    body.action === "dismiss"
      ? "DISMISSED"
      : body.action === "resolve" || body.action === "suspend"
        ? "ACTION_TAKEN"
        : null;
  if (!status)
    return Response.json({ error: "Unknown action" }, { status: 400 });
  await db.report.update({
    where: { id },
    data: { status, resolvedAt: new Date(), resolvedById: gate.session.user.id },
  });
  await auditTutor(gate.session.user.id, `tutor_report.${body.action}`, "Report", id);
  return Response.json({ ok: true });
}
