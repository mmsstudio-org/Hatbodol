// GET /api/tutors — public tutor list (module-gated).
// Filters: subject, class, area, online=1, available=1,
// salaryMax (tutor minimum within budget), salaryMinAbove
// (tutor minimum above the amount, the 20,000+ band),
// q (name/university).
// Sort: newest | salary_low | salary_high | experience. Paginated.
import db from "@/lib/db";
import { tutorModuleGate } from "@/lib/tutor-api";
import {
  TUTOR_USER_SELECT,
  areaNames,
  expireTutors,
  tutorDto,
  type TutorProfileRow,
} from "@/lib/tutors";

export async function GET(request: Request) {
  const gate = await tutorModuleGate();
  if (gate) return gate;
  await expireTutors();
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const perPage = Math.min(24, Math.max(1, Number(searchParams.get("perPage") ?? "12") || 12));
  const subject = searchParams.get("subject") ?? "";
  const classLevel = searchParams.get("class") ?? "";
  const area = searchParams.get("area") ?? "";
  const online = searchParams.get("online") === "1";
  const available = searchParams.get("available") === "1";
  const salaryMax = Number(searchParams.get("salaryMax") ?? "0") || 0;
  const salaryMinAbove =
    Number(searchParams.get("salaryMinAbove") ?? "0") || 0;
  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);
  const sort = searchParams.get("sort") ?? "newest";
  const where: Record<string, unknown> = {
    status: "ACTIVE",
    isPublic: true,
    expiresAt: { gt: new Date() },
  };
  if (subject) where.subjects = { has: subject };
  if (classLevel) where.classes = { has: classLevel };
  if (area) where.areaIds = { has: area };
  if (online) where.online = true;
  if (available) where.isAvailable = true;
  if (salaryMinAbove > 0) where.salaryMin = { gt: salaryMinAbove };
  else if (salaryMax > 0) where.salaryMin = { lte: salaryMax };
  if (q) {
    where.OR = [
      { university: { contains: q, mode: "insensitive" } },
      { department: { contains: q, mode: "insensitive" } },
      { user: { name: { contains: q, mode: "insensitive" } } },
      { user: { displayName: { contains: q, mode: "insensitive" } } },
    ];
  }
  const orderBy =
    sort === "salary_low"
      ? [{ salaryMin: "asc" as const }]
      : sort === "salary_high"
        ? [{ salaryMax: "desc" as const }]
        : sort === "experience"
          ? [{ experienceYears: "desc" as const }]
          : [{ isAvailable: "desc" as const }, { verified: "desc" as const }, { createdAt: "desc" as const }];
  const [rows, total] = await Promise.all([
    db.tutorProfile.findMany({
      where: where as never,
      include: { user: { select: TUTOR_USER_SELECT } },
      orderBy,
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.tutorProfile.count({ where: where as never }),
  ]);
  const list = rows as unknown as TutorProfileRow[];
  const areas = await areaNames(list.flatMap((r) => r.areaIds));
  return Response.json({
    items: list.map((r) => tutorDto(r, areas, r.contactPublic)),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
