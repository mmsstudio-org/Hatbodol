// HatBodol — report submission.
// POST /api/reports { listingId?, targetUserId?, reason, details? }
//   Signed-in users only. Exactly one target: a listing, or a user
//   (phone_misuse reports target a user). Reason is a short key such
//   as suspicious_price, fake_book, safety_issue or phone_misuse.
//   Filing a report on a listing bumps its reportCount.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import db from "@/lib/db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { tutorsEnabled } from "@/lib/tutors";
import { notifyTutorReportTelegram } from "@/lib/tutor-telegram";
import { after } from "next/server";

const REASONS = [
  "suspicious_price",
  "phone_or_address",
  "fake_book",
  "safety_issue",
  "phone_misuse",
  "tutor_fake",
  "tutor_safety",
  "tutor_contact_misuse",
  "other",
] as const;

export async function POST(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limited = await enforceRateLimit({
    bucket: "report_create",
    request,
    userId: session.user.id,
    userLimitKey: "rate_limit_report_user_per_hour",
    ipLimitKey: "rate_limit_report_ip_per_hour",
    failClosed: true,
  });
  if (limited) return limited;
  let body: {
    listingId?: unknown;
    targetUserId?: unknown;
    tutorProfileId?: unknown;
    reason?: unknown;
    details?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const listingId = typeof body.listingId === "string" ? body.listingId : null;
  const targetUserId =
    typeof body.targetUserId === "string" ? body.targetUserId : null;
  const tutorProfileId =
    typeof body.tutorProfileId === "string" ? body.tutorProfileId : null;
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const details = typeof body.details === "string" ? body.details.trim() : "";
  if (!listingId && !targetUserId && !tutorProfileId) {
    return Response.json(
      { error: "listingId, targetUserId or tutorProfileId is required" },
      { status: 400 },
    );
  }
  if ([listingId, targetUserId, tutorProfileId].filter(Boolean).length > 1) {
    return Response.json(
      { error: "report one target only" },
      { status: 400 },
    );
  }
  if (!REASONS.includes(reason as (typeof REASONS)[number])) {
    return Response.json({ error: "invalid reason" }, { status: 400 });
  }
  if (details.length > 1000) {
    return Response.json({ error: "details too long" }, { status: 400 });
  }
  if (listingId) {
    const listing = await db.listing.findUnique({
      where: { id: listingId },
      select: { id: true, status: true },
    });
    // Only publicly visible listings are reportable. A REVIEW /
    // REJECTED / HIDDEN listing answers the same 404 as a missing
    // one, so the endpoint is not an existence oracle over hidden
    // content.
    const visible = listing
      ? ["ACTIVE", "RESERVED", "SOLD"].includes(
          (listing as { status: string }).status,
        )
      : false;
    if (!visible) {
      return Response.json({ error: "listing not found" }, { status: 404 });
    }
  }
  if (tutorProfileId) {
    if (!(await tutorsEnabled())) {
      return Response.json({ error: "tutor not found" }, { status: 404 });
    }
    const tutor = await db.tutorProfile.findUnique({
      where: { id: tutorProfileId },
      select: { id: true, userId: true, status: true },
    });
    const t = tutor as { userId: string; status: string } | null;
    if (!t || t.status !== "ACTIVE") {
      return Response.json({ error: "tutor not found" }, { status: 404 });
    }
    if (t.userId === session.user.id) {
      return Response.json(
        { error: "you cannot report yourself" },
        { status: 400 },
      );
    }
  }
  if (targetUserId) {
    if (targetUserId === session.user.id) {
      return Response.json(
        { error: "you cannot report yourself" },
        { status: 400 },
      );
    }
    const target = await db.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });
    if (!target) {
      return Response.json({ error: "user not found" }, { status: 404 });
    }
  }
  const report = await db.report.create({
    data: {
      reporterId: session.user.id,
      listingId,
      targetUserId,
      tutorProfileId,
      reason,
      details: details || null,
      priority:
      reason === "safety_issue" || reason === "tutor_safety"
        ? "URGENT"
        : "NORMAL",
    },
  });
  if (listingId) {
    await db.listing
      .update({
        where: { id: listingId },
        data: { reportCount: { increment: 1 } },
      })
      .catch(() => undefined);
  }
  if (tutorProfileId) {
    await db.tutorProfile
      .update({
        where: { id: tutorProfileId },
        data: { reportCount: { increment: 1 } },
      })
      .catch(() => undefined);
    const reportId = report.id;
    after(async () => {
      await notifyTutorReportTelegram(reportId);
    });
  }
  return Response.json({ ok: true, id: report.id }, { status: 201 });
}
