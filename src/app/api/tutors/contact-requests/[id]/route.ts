// PATCH /api/tutors/contact-requests/[id] { action: accept|decline }
import db from "@/lib/db";
import { guardJsonMutation } from "@/lib/request-guard";
import { notifyUser } from "@/lib/push";
import { tutorErr, tutorModuleGate, tutorRateLimit, tutorSessionUser } from "@/lib/tutor-api";
import { auditTutor } from "@/lib/tutors";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = guardJsonMutation(request);
  if (guard) return guard;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const user = await tutorSessionUser();
  if (!user) return tutorErr("Unauthorized", 401);
  const limited = await tutorRateLimit(request, user.id);
  if (limited) return limited;
  const { id } = await params;
  let body: Record<string, unknown>;
  try { body = (await request.json()) as Record<string, unknown>; } catch { return tutorErr("Invalid JSON", 400); }
  const action = body.action;
  if (action !== "accept" && action !== "decline") return tutorErr("action must be accept or decline", 400);
  const row = await db.tutorContactRequest.findUnique({
    where: { id },
    include: { tutorProfile: { select: { userId: true } } },
  });
  if (!row) return tutorErr("Request not found", 404);
  const r = row as unknown as { guardianId: string; status: string; tutorProfileId: string; tutorProfile: { userId: string } };
  if (r.tutorProfile.userId !== user.id) return tutorErr("Forbidden", 403);
  if (r.status !== "PENDING") return tutorErr("সিদ্ধান্ত ইতিমধ্যে হয়েছে / Already decided", 400);
  await db.tutorContactRequest.update({
    where: { id },
    data: { status: action === "accept" ? "ACCEPTED" : "DECLINED", decidedAt: new Date() },
  });
  await auditTutor(user.id, "tutor.contact_decision", "TutorContactRequest", id, { action });
  await notifyUser({
    userId: r.guardianId,
    type: "TUTOR_CONTACT_ACCEPTED",
    titleBn: action === "accept" ? "টিউটর যোগাযোগে রাজি হয়েছেন" : "টিউটর অনুরোধটি গ্রহণ করেননি",
    titleEn: action === "accept" ? "The tutor accepted your contact request" : "The tutor declined your request",
    url: action === "accept" ? `/tutors/${r.tutorProfileId}` : "/tutors",
  }).catch(() => undefined);
  return Response.json({ ok: true });
}
