// GET /api/guardian-requests/[id] — public detail when APPROVED;
// owner also sees REVIEW/REJECTED/CLOSED + matching tutors.
// PATCH — owner edit/resubmit (REJECTED or REVIEW edit returns
// to REVIEW), close, reopen (back to REVIEW).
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
  matchingTutorsForGuardian,
  type GuardianRow,
} from "@/lib/tutors";
import { notifyGuardianReviewTelegram } from "@/lib/tutor-telegram";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  void request;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const { id } = await params;
  const row = await db.guardianRequest.findUnique({
    where: { id },
    include: GUARDIAN_INCLUDE,
  });
  if (!row) return tutorErr("Post not found", 404);
  const g = row as unknown as GuardianRow & { reviewNote: string | null; resubmitCount: number };
  const viewer = await tutorSessionUser();
  const isOwner = viewer?.id === g.guardianId;
  if (g.status !== "APPROVED" && !isOwner) return tutorErr("Post not found", 404);
  let reveal = isOwner;
  let applicationState: string | null = null;
  if (viewer && !isOwner) {
    const app = await db.tutorApplication.findFirst({
      where: {
        guardianRequestId: id,
        tutorProfile: { userId: viewer.id },
      },
      select: { status: true },
    });
    applicationState = (app as { status: string } | null)?.status ?? null;
    if (applicationState === "ACCEPTED") reveal = true;
  }
  const matches = isOwner ? await matchingTutorsForGuardian(g, 6) : [];
  return Response.json({
    post: {
      ...guardianDto(g, reveal),
      reviewNote: isOwner ? g.reviewNote : null,
      resubmitCount: g.resubmitCount,
    },
    isOwner,
    applicationState,
    matches,
  });
}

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
  const row = await db.guardianRequest.findUnique({
    where: { id },
    select: { guardianId: true, status: true },
  });
  if (!row) return tutorErr("Post not found", 404);
  const g = row as { guardianId: string; status: string };
  if (g.guardianId !== user.id) return tutorErr("Forbidden", 403);
  let body: Record<string, unknown>;
  try { body = (await request.json()) as Record<string, unknown>; } catch { return tutorErr("Invalid JSON", 400); }
  const action = typeof body.action === "string" ? body.action : "edit";
  if (action === "close") {
    await db.guardianRequest.update({ where: { id }, data: { status: "CLOSED" } });
    await auditTutor(user.id, "guardian.update", "GuardianRequest", id, { action });
    return Response.json({ ok: true, status: "CLOSED" });
  }
  if (action === "reopen") {
    await db.guardianRequest.update({
      where: { id },
      data: { status: "REVIEW", reviewNote: null, expiresAt: new Date(Date.now() + 30 * 86400000) },
    });
    await auditTutor(user.id, "guardian.update", "GuardianRequest", id, { action });
    after(async () => { await notifyGuardianReviewTelegram(id); });
    return Response.json({ ok: true, status: "REVIEW" });
  }
  const parsed = parseGuardianInput(body);
  if (!parsed.ok) return tutorErr(parsed.error, 400);
  const wasRejected = g.status === "REJECTED";
  await db.guardianRequest.update({
    where: { id },
    data: {
      ...parsed.data,
      status: "REVIEW",
      reviewNote: null,
      ...(wasRejected ? { resubmitCount: { increment: 1 } } : {}),
      expiresAt: new Date(Date.now() + 30 * 86400000),
    },
  });
  await auditTutor(user.id, "guardian.update", "GuardianRequest", id, {
    action: wasRejected ? "resubmit" : "edit",
  });
  after(async () => { await notifyGuardianReviewTelegram(id); });
  return Response.json({ ok: true, status: "REVIEW" });
}
