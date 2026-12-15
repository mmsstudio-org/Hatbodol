// POST /api/tutors/[id]/contact { note? } — guardian asks for
// contact access. Accept reveals contact both ways.
import db from "@/lib/db";
import { guardJsonMutation } from "@/lib/request-guard";
import { notifyUser } from "@/lib/push";
import {
  cleanText,
  tutorErr,
  tutorModuleGate,
  tutorRateLimit,
  tutorSessionUser,
} from "@/lib/tutor-api";
import { auditTutor, expireTutors } from "@/lib/tutors";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = guardJsonMutation(request);
  if (guard) return guard;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const user = await tutorSessionUser();
  if (!user) return tutorErr("Unauthorized", 401);
  const limited = await tutorRateLimit(request, user.id);
  if (limited) return limited;
  await expireTutors();
  const { id } = await params;
  const tutor = await db.tutorProfile.findUnique({
    where: { id },
    select: { id: true, userId: true, status: true, expiresAt: true, contactPublic: true, isPublic: true },
  });
  if (!tutor) return tutorErr("Tutor not found", 404);
  const t = tutor as { id: string; userId: string; status: string; expiresAt: Date | null; contactPublic: boolean; isPublic: boolean };
  if (t.userId === user.id) return tutorErr("নিজের প্রোফাইলে অনুরোধ করা যাবে না / You cannot request your own profile", 400);
  if (t.status !== "ACTIVE" || !t.isPublic || !t.expiresAt || t.expiresAt.getTime() <= Date.now())
    return tutorErr("Tutor not found", 404);
  if (t.contactPublic)
    return tutorErr("যোগাযোগ ইতিমধ্যে সবার জন্য খোলা / Contact is already public", 400);
  let body: Record<string, unknown> = {};
  try { body = (await request.json()) as Record<string, unknown>; } catch { /* note optional */ }
  const existing = await db.tutorContactRequest.findFirst({
    where: { guardianId: user.id, tutorProfileId: id, status: { in: ["PENDING", "ACCEPTED"] } },
    select: { id: true, status: true },
  });
  if (existing)
    return tutorErr("আগেই অনুরোধ পাঠানো হয়েছে / You already sent a request", 400);
  const created = await db.tutorContactRequest.create({
    data: { guardianId: user.id, tutorProfileId: id, note: cleanText(body.note, 300) },
    select: { id: true },
  });
  await auditTutor(user.id, "tutor.contact_request", "TutorProfile", id);
  await notifyUser({
    userId: t.userId,
    type: "TUTOR_CONTACT_REQUEST",
    titleBn: "যোগাযোগের অনুরোধ এসেছে",
    titleEn: "New contact request",
    bodyBn: user.name ?? undefined,
    bodyEn: user.name ?? undefined,
    url: "/profile/tutor",
  }).catch(() => undefined);
  return Response.json({ ok: true, id: (created as { id: string }).id }, { status: 201 });
}
