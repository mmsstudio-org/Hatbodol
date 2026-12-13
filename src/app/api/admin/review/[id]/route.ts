// HatBodol — admin review decision for one listing.
// PATCH /api/admin/review/[id] { action: "approve" | "reject", reason? }
//   approve -> ACTIVE (published now), reject -> REJECTED with the
//   reason saved as reviewNote. The seller is notified either way.

import { after } from "next/server";
import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import {
  postListingToChannel,
  updateTelegramReviewDecisionMessage,
} from "@/lib/telegram";
import { requireTotpWindow } from "@/lib/totp";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.review" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: { action?: unknown; reason?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const action = body.action;
  if (action !== "approve" && action !== "reject") {
    return Response.json(
      { error: "action must be approve or reject" },
      { status: 400 },
    );
  }
  const reason =
    typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  const listing = await db.listing.findUnique({
    where: { id },
    select: { id: true, status: true, sellerId: true, title: true },
  });
  if (!listing) {
    return Response.json({ error: "listing not found" }, { status: 404 });
  }
  // Reject kills the seller's post, so it needs the 2FA window
  // (Batch 2 Step 3). Approve stays ungated.
  if (action === "reject") {
    const totp = await requireTotpWindow(gate.session.user.id);
    if (!totp.ok) {
      return Response.json(
        { error: "TOTP verification required", needTwoFactor: true },
        { status: 403 },
      );
    }
  }
  if ((listing as { status: string }).status !== "REVIEW") {
    return Response.json(
      { error: "listing is not awaiting review" },
      { status: 400 },
    );
  }
  const l = listing as { id: string; sellerId: string; title: string };
  const approved = action === "approve";
  await db.listing.update({
    where: { id },
    data: approved
      ? { status: "ACTIVE", publishedAt: new Date() }
      : { status: "REJECTED", reviewNote: reason || null },
  });
  await db.notification
    .create({
      data: {
        userId: l.sellerId,
        type: approved ? "LISTING_APPROVED" : "LISTING_REJECTED",
        titleBn: approved
          ? "আপনার বিজ্ঞাপন অনুমোদিত হয়েছে"
          : "আপনার বিজ্ঞাপন প্রত্যাখ্যান করা হয়েছে",
        titleEn: approved
          ? "Your listing was approved"
          : "Your listing was rejected",
        bodyBn: approved ? l.title : reason || null,
        bodyEn: approved ? l.title : reason || null,
        listingId: id,
      },
    })
    .catch(() => undefined);
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: approved ? "listing.approve" : "listing.reject",
      entityType: "Listing",
      entityId: id,
      details: { reason: reason || null },
    },
  });
  // Keep the original Telegram review message in sync, and post
  // approved listings to the Telegram channel (public info only).
  // Fire-and-forget: Telegram failures never break the decision.
  after(async () => {
    await updateTelegramReviewDecisionMessage(id, approved);
    if (approved) await postListingToChannel(id);
  });
  return Response.json({ ok: true, status: approved ? "ACTIVE" : "REJECTED" });
}
