// GET /api/guardian-requests — public APPROVED tutor-wanted
// posts, filters + pagination. POST — create (goes to REVIEW,
// admin/Telegram approve before public, like listings).
import { after } from "next/server";
import db from "@/lib/db";
import { guardJsonMutation } from "@/lib/request-guard";
import {
  parseGuardianInput,
  tutorErr,
  tutorModuleGate,
  tutorRateLimit,
  tutorSessionUser,
} from "@/lib/tutor-api";
import {
  GUARDIAN_INCLUDE,
  auditTutor,
  guardianDto,
  type GuardianRow,
} from "@/lib/tutors";
import { notifyGuardianReviewTelegram } from "@/lib/tutor-telegram";
import { phonePostingBlocked } from "@/lib/phone";

export async function GET(request: Request) {
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const perPage = Math.min(24, Math.max(1, Number(searchParams.get("perPage") ?? "12") || 12));
  const subject = searchParams.get("subject") ?? "";
  const classLevel = searchParams.get("class") ?? "";
  const area = searchParams.get("area") ?? "";
  const online = searchParams.get("online") === "1";
  const where: Record<string, unknown> = { status: "APPROVED" };
  if (subject) where.subjects = { has: subject };
  if (classLevel) where.classLevel = classLevel;
  if (area) where.areaId = area;
  if (online) where.online = true;
  const [rows, total] = await Promise.all([
    db.guardianRequest.findMany({
      where: where as never,
      include: GUARDIAN_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.guardianRequest.count({ where: where as never }),
  ]);
  return Response.json({
    items: (rows as unknown as GuardianRow[]).map((r) => guardianDto(r, false)),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}

export async function POST(request: Request) {
  const guard = guardJsonMutation(request);
  if (guard) return guard;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const user = await tutorSessionUser();
  if (!user) return tutorErr("Unauthorized", 401);
  const limited = await tutorRateLimit(request, user.id);
  if (limited) return limited;
  let body: Record<string, unknown>;
  try { body = (await request.json()) as Record<string, unknown>; } catch { return tutorErr("Invalid JSON", 400); }
  // Same posting gate as listings: required + unverified blocks.
  if (await phonePostingBlocked(user.id)) {
    return tutorErr("পোস্ট করতে আগে ফোন নম্বর যাচাই করুন। প্রোফাইলের ফোন কার্ড থেকে SMS কোড দিয়ে যাচাই করা যাবে। / Verify your phone number before posting. You can verify with an SMS code from the phone card on your profile.", 403);
  }
  const parsed = parseGuardianInput(body);
  if (!parsed.ok) return tutorErr(parsed.error, 400);
  if (parsed.data.areaId) {
    const area = await db.addressNode.findUnique({
      where: { id: parsed.data.areaId },
      select: { id: true },
    });
    if (!area) return tutorErr("এলাকা ঠিক নয় / Area is not valid", 400);
  }
  const openCount = await db.guardianRequest.count({
    where: { guardianId: user.id, status: { in: ["REVIEW", "APPROVED"] } },
  });
  if (openCount >= 5)
    return tutorErr("একসাথে সর্বোচ্চ ৫টি পোস্ট রাখা যায় / At most 5 open posts at a time", 400);
  const created = await db.guardianRequest.create({
    data: {
      guardianId: user.id,
      ...parsed.data,
      status: "REVIEW",
      expiresAt: new Date(Date.now() + 30 * 86400000),
    },
    select: { id: true },
  });
  const id = (created as { id: string }).id;
  await auditTutor(user.id, "guardian.create", "GuardianRequest", id);
  after(async () => {
    await notifyGuardianReviewTelegram(id);
  });
  return Response.json({ ok: true, id, status: "REVIEW" }, { status: 201 });
}
