// Bulk free tutor access: every verified ACTIVE/EXPIRED tutor
// gets +days. GET returns the eligible count for the confirm
// modal, POST performs the grant.
import { adminSession } from "@/lib/admin-guard";
import {
  countBulkGrantEligible,
  grantAllTutorsFreeAccess,
} from "@/lib/tutor-decisions";

export async function GET() {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  return Response.json({ eligible: await countBulkGrantEligible() });
}

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  const body = (await request.json().catch(() => ({}))) as {
    days?: number;
    reason?: string;
  };
  const result = await grantAllTutorsFreeAccess({
    days: Number(body.days),
    reason: (body.reason ?? "").trim(),
    actorId: gate.session.user.id,
  });
  if (!result.ok)
    return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ ok: true, granted: result.granted });
}
