// HatBodol — admin actions on one listing.
// PATCH /api/admin/listings/[id]
//   { action: "hide" }    -> HIDDEN (leaves the public feed)
//   { action: "unhide" }  -> ACTIVE again (only from HIDDEN)
//   { action: "reject", reason? } -> REJECTED, reason as reviewNote
//   { action: "delete" }  -> hard delete, image files removed too
// Every action is audit-logged.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { deleteListingWithImages } from "@/lib/cleanup";
import { requireTotpWindow } from "@/lib/totp";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.listings" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: { action?: unknown; reason?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const action = body.action;
  const listing = await db.listing.findUnique({
    where: { id },
    select: { id: true, status: true, sellerId: true },
  });
  if (!listing) {
    return Response.json({ error: "listing not found" }, { status: 404 });
  }
  const reason =
    typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  const actorId = gate.session.user.id;

  // Hard delete and reject are destructive: they need the 2FA
  // window (Batch 2 Step 3). Hide / unhide are reversible
  // moderation and stay ungated.
  if (action === "delete" || action === "reject") {
    const totp = await requireTotpWindow(actorId);
    if (!totp.ok) {
      return Response.json(
        { error: "TOTP verification required", needTwoFactor: true },
        { status: 403 },
      );
    }
  }

  if (action === "delete") {
    // Shared helper: deletes the listing and every uploaded image
    // file from its original provider, audit-logs counts and any
    // file failures. Drive images have no file to delete.
    const result = await deleteListingWithImages(id, actorId, reason);
    return Response.json({ ok: true, status: "DELETED", ...result });
  }
  if (action === "hide") {
    await db.listing.update({ where: { id }, data: { status: "HIDDEN" } });
    await db.auditLog.create({
      data: {
        actorId,
        action: "listing.hide",
        entityType: "Listing",
        entityId: id,
        details: { reason: reason || null },
      },
    });
    return Response.json({ ok: true, status: "HIDDEN" });
  }
  if (action === "unhide") {
    if ((listing as { status: string }).status !== "HIDDEN") {
      return Response.json(
        { error: "only a hidden listing can be unhidden" },
        { status: 400 },
      );
    }
    await db.listing.update({
      where: { id },
      data: { status: "ACTIVE", publishedAt: new Date() },
    });
    await db.auditLog.create({
      data: {
        actorId,
        action: "listing.unhide",
        entityType: "Listing",
        entityId: id,
        details: {},
      },
    });
    return Response.json({ ok: true, status: "ACTIVE" });
  }
  if (action === "reject") {
    await db.listing.update({
      where: { id },
      data: { status: "REJECTED", reviewNote: reason || null },
    });
    await db.auditLog.create({
      data: {
        actorId,
        action: "listing.reject",
        entityType: "Listing",
        entityId: id,
        details: { reason: reason || null },
      },
    });
    return Response.json({ ok: true, status: "REJECTED" });
  }
  return Response.json({ error: "unknown action" }, { status: 400 });
}
