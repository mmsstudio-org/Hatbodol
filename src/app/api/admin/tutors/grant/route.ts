// Grant free tutor access to any user (even without a profile
// yet): choose a package or a custom valid-until date.
import { adminSession } from "@/lib/admin-guard";
import { grantTutorFreeAccess } from "@/lib/tutor-decisions";

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  const body = (await request.json().catch(() => ({}))) as {
    userId?: string;
    packageId?: string;
    validUntil?: string;
    reason?: string;
  };
  if (!body.userId)
    return Response.json({ error: "User is required" }, { status: 400 });
  const result = await grantTutorFreeAccess({
    userId: body.userId,
    packageId: body.packageId || null,
    validUntil: body.validUntil ? new Date(body.validUntil) : null,
    reason: (body.reason ?? "").trim(),
    actorId: gate.session.user.id,
  });
  if (!result.ok)
    return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ ok: true, expiresAt: result.expiresAt, appliedNow: result.appliedNow });
}
