// POST /api/guardian-requests/[id]/apply { note? } — an ACTIVE
// tutor applies to an APPROVED guardian post.
import db from "@/lib/db";
import { guardJsonMutation } from "@/lib/request-guard";
import { notifyUser } from "@/lib/push";
import { cleanText, tutorErr, tutorModuleGate, tutorRateLimit, tutorSessionUser } from "@/lib/tutor-api";
import { auditTutor, expireTutors } from "@/lib/tutors";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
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
  const [post, profile] = await Promise.all([
    db.guardianRequest.findUnique({
      where: { id },
      select: { id: true, guardianId: true, status: true },
    }),
    db.tutorProfile.findUnique({
      where: { userId: user.id },
      select: { id: true, status: true, expiresAt: true, isPublic: true },
    }),
  ]);
  if (!post || (post as { status: string }).status !== "APPROVED")
    return tutorErr("Post not found", 404);
  const g = post as { guardianId: string };
  if (g.guardianId === user.id)
    return tutorErr("নিজের পোস্টে আবেদন করা যাবে না / You cannot apply to your own post", 400);
  if (!profile)
    return tutorErr("আগে টিউটর প্রোফাইল তৈরি করুন / Create your tutor profile first", 400);
  const p = profile as { id: string; status: string; expiresAt: Date | null; isPublic: boolean };
  if (p.status !== "ACTIVE" || !p.expiresAt || p.expiresAt.getTime() <= Date.now())
    return tutorErr(
      "আবেদন করতে সক্রিয় টিউটর প্রোফাইল লাগবে / An active tutor profile is required to apply",
      403,
    );
  if (!p.isPublic)
    return tutorErr(
      "প্রোফাইল লুকানো আছে। আবেদন করতে আগে প্রোফাইল আবার সবার জন্য চালু করুন / Your profile is hidden. Make it public again before applying",
      403,
    );
  let body: Record<string, unknown> = {};
  try { body = (await request.json()) as Record<string, unknown>; } catch { /* note optional */ }
  const existing = await db.tutorApplication.findUnique({
    where: { tutorProfileId_guardianRequestId: { tutorProfileId: p.id, guardianRequestId: id } },
    select: { id: true, status: true },
  });
  if (existing && (existing as { status: string }).status !== "DECLINED")
    return tutorErr("আগেই আবেদন করা হয়েছে / You already applied", 400);
  const note = cleanText(body.note, 300);
  if (existing) {
    await db.tutorApplication.update({
      where: { id: (existing as { id: string }).id },
      data: { note, status: "PENDING", decidedAt: null },
    });
  } else {
    await db.tutorApplication.create({
      data: { tutorProfileId: p.id, guardianRequestId: id, note },
    });
  }
  await auditTutor(user.id, "tutor.application", "GuardianRequest", id);
  await notifyUser({
    userId: g.guardianId,
    type: "TUTOR_APPLICATION",
    titleBn: "নতুন টিউটর আবেদন এসেছে",
    titleEn: "New tutor application",
    bodyBn: user.name ?? undefined,
    bodyEn: user.name ?? undefined,
    url: "/profile/guardian",
  }).catch(() => undefined);
  return Response.json({ ok: true }, { status: 201 });
}
