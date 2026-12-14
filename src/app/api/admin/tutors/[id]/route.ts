// Admin tutor actions: verify approve/reject, suspend,
// reactivate, remove, grant free access.
import { adminSession } from "@/lib/admin-guard";
import {
  decideTutorVerification,
  grantTutorFreeAccess,
  reactivateTutor,
  removeTutor,
  suspendTutor,
} from "@/lib/tutor-decisions";
import db from "@/lib/db";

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
    packageId?: string;
    validUntil?: string;
  };
  const actorId = gate.session.user.id;
  const reason = (body.reason ?? "").trim().slice(0, 500);
  let result: { ok: boolean; error?: string };
  if (body.action === "verify_approve")
    result = await decideTutorVerification(id, true, reason, actorId, "admin");
  else if (body.action === "verify_reject") {
    if (!reason)
      return Response.json({ error: "A reject reason is required" }, { status: 400 });
    result = await decideTutorVerification(id, false, reason, actorId, "admin");
  } else if (body.action === "suspend")
    result = await suspendTutor(id, reason, actorId, "admin");
  else if (body.action === "reactivate")
    result = await reactivateTutor(id, actorId);
  else if (body.action === "remove")
    result = await removeTutor(id, actorId);
  else if (body.action === "grant_free") {
    const profile = await db.tutorProfile.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!profile)
      return Response.json({ error: "Tutor not found" }, { status: 404 });
    const grant = await grantTutorFreeAccess({
      userId: (profile as { userId: string }).userId,
      packageId: body.packageId || null,
      validUntil: body.validUntil ? new Date(body.validUntil) : null,
      reason,
      actorId,
    });
    if (!grant.ok)
      return Response.json({ error: grant.error }, { status: 400 });
    return Response.json({ ok: true, expiresAt: grant.expiresAt });
  } else {
    return Response.json({ error: "Unknown action" }, { status: 400 });
  }
  if (!result.ok)
    return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ ok: true });
}
