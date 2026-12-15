// GET /api/tutors/[id] — public detail. Phone only when the
// tutor made it public, or the viewer is the owner / has an
// accepted contact request or application with this tutor.
import db from "@/lib/db";
import { tutorModuleGate, tutorSessionUser } from "@/lib/tutor-api";
import {
  TUTOR_USER_SELECT,
  areaNames,
  expireTutors,
  tutorDto,
  type TutorProfileRow,
} from "@/lib/tutors";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  void request;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  await expireTutors();
  const { id } = await params;
  const row = await db.tutorProfile.findUnique({
    where: { id },
    include: { user: { select: TUTOR_USER_SELECT } },
  });
  if (!row) return Response.json({ error: "Tutor not found" }, { status: 404 });
  const tutor = row as unknown as TutorProfileRow;
  const viewer = await tutorSessionUser();
  const isOwner = viewer?.id === tutor.userId;
  const live =
    tutor.status === "ACTIVE" &&
    tutor.isPublic &&
    tutor.expiresAt !== null &&
    tutor.expiresAt.getTime() > Date.now();
  if (!live && !isOwner)
    return Response.json({ error: "Tutor not found" }, { status: 404 });
  let reveal = tutor.contactPublic || isOwner;
  let contactState: string | null = null;
  if (viewer && !isOwner) {
    const [contact, application] = await Promise.all([
      db.tutorContactRequest.findFirst({
        where: { guardianId: viewer.id, tutorProfileId: id },
        orderBy: { createdAt: "desc" },
        select: { status: true },
      }),
      db.tutorApplication.findFirst({
        where: {
          tutorProfileId: id,
          status: "ACCEPTED",
          guardianRequest: { guardianId: viewer.id },
        },
        select: { id: true },
      }),
    ]);
    contactState = (contact as { status: string } | null)?.status ?? null;
    if (contactState === "ACCEPTED" || application) reveal = true;
  }
  if (live && !isOwner) {
    void db.tutorProfile
      .update({ where: { id }, data: { viewCount: { increment: 1 } } })
      .catch(() => undefined);
  }
  const areas = await areaNames(tutor.areaIds);
  return Response.json({
    tutor: tutorDto(tutor, areas, reveal),
    isOwner,
    contactState,
  });
}
