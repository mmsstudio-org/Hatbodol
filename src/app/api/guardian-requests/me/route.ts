// GET /api/guardian-requests/me — my posts with applications
// received and matching tutors per post.
import db from "@/lib/db";
import { tutorErr, tutorModuleGate, tutorSessionUser } from "@/lib/tutor-api";
import {
  GUARDIAN_INCLUDE,
  TUTOR_USER_SELECT,
  areaNames,
  guardianDto,
  matchingTutorsForGuardian,
  tutorDto,
  type GuardianRow,
  type TutorProfileRow,
} from "@/lib/tutors";

export async function GET(request: Request) {
  void request;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const user = await tutorSessionUser();
  if (!user) return tutorErr("Unauthorized", 401);
  const rows = await db.guardianRequest.findMany({
    where: { guardianId: user.id },
    include: {
      ...GUARDIAN_INCLUDE,
      applications: {
        include: {
          tutorProfile: { include: { user: { select: TUTOR_USER_SELECT } } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const list = rows as unknown as (GuardianRow & {
    reviewNote: string | null;
    resubmitCount: number;
    applications: {
      id: string; note: string; status: string; createdAt: Date;
      tutorProfile: TutorProfileRow;
    }[];
  })[];
  const areas = await areaNames(
    list.flatMap((g) => g.applications.flatMap((a) => a.tutorProfile.areaIds)),
  );
  const posts = [];
  for (const g of list) {
    posts.push({
      ...guardianDto(g, true),
      reviewNote: g.reviewNote,
      resubmitCount: g.resubmitCount,
      applications: g.applications.map((a) => ({
        id: a.id,
        note: a.note,
        status: a.status,
        createdAt: a.createdAt.toISOString(),
        tutor: tutorDto(a.tutorProfile, areas, a.status === "ACCEPTED" || a.tutorProfile.contactPublic),
      })),
      matches:
        g.status === "APPROVED" ? await matchingTutorsForGuardian(g, 6) : [],
    });
  }
  return Response.json({ posts });
}
