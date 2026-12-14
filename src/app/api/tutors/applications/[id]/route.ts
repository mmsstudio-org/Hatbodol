// PATCH /api/tutors/applications/[id] { action: accept|reject }
// Guardian decides on a tutor application; accept reveals
// contact both ways.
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
  if (action !== "accept" && action !== "reject") return tutorErr("action must be accept or reject", 400);
  const row = await db.tutorApplication.findUnique({
    where: { id },
    include: {
      guardianRequest: { select: { guardianId: true } },
      tutorProfile: { select: { userId: true } },
    },
  });
  if (!row) return tutorErr("Application not found", 404);
  const r = row as unknown as {
    status: string;
    guardianRequest: { guardianId: string };
    tutorProfile: { userId: string };
  };
  if (r.guardianRequest.guardianId !== user.id) return tutorErr("Forbidden", 403);
  if (r.status !== "PENDING") return tutorErr("সিদ্ধান্ত ইতিমধ্যে হয়েছে / Already decided", 400);
  await db.tutorApplication.update({
    where: { id },
    data: { status: action === "accept" ? "ACCEPTED" : "DECLINED", decidedAt: new Date() },
  });
  await auditTutor(user.id, "tutor.application_decision", "TutorApplication", id, { action });
  await notifyUser({
    userId: r.tutorProfile.userId,
    type: "TUTOR_APPLICATION_ACCEPTED",
    titleBn: action === "accept" ? "আপনার আবেদন গ্রহণ করা হয়েছে" : "আপনার আবেদন গ্রহণ করা হয়নি",
    titleEn: action === "accept" ? "Your application was accepted" : "Your application was not accepted",
    url: "/profile/tutor",
  }).catch(() => undefined);
  return Response.json({ ok: true });
}
