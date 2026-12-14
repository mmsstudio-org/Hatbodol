// Admin guardian post approve/reject with reason.
import { adminSession } from "@/lib/admin-guard";
import { decideGuardianPost } from "@/lib/tutor-decisions";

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
  const reason = (body.reason ?? "").trim().slice(0, 500);
  if (body.action !== "approve" && body.action !== "reject")
    return Response.json({ error: "Unknown action" }, { status: 400 });
  if (body.action === "reject" && !reason)
    return Response.json({ error: "A reject reason is required" }, { status: 400 });
  const result = await decideGuardianPost(
    id,
    body.action === "approve",
    reason,
    gate.session.user.id,
    "admin",
  );
  if (!result.ok)
    return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ ok: true });
}
