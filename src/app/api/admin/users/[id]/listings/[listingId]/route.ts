// HatBadal — deactivate one post from Admin > Users.
// PATCH /api/admin/users/[id]/listings/[listingId] { action: "hide" }
//   Sets the listing HIDDEN (it leaves the public feed). Admin /
//   Super Admin. Audit-logged as listing.hide.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; listingId: string }> },
) {
  const gate = await adminSession({ permission: "admin.users" });
  if (!gate.ok) return gate.response;
  const { id, listingId } = await params;
  let body: { action?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (body.action !== "hide") {
    return Response.json({ error: "action must be hide" }, { status: 400 });
  }
  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: { id: true, sellerId: true, status: true },
  });
  if (!listing || (listing as { sellerId: string }).sellerId !== id) {
    return Response.json({ error: "listing not found" }, { status: 404 });
  }
  await db.listing.update({
    where: { id: listingId },
    data: { status: "HIDDEN" },
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "listing.hide",
      entityType: "Listing",
      entityId: listingId,
      details: { via: "admin.users", sellerId: id },
    },
  });
  return Response.json({ ok: true, status: "HIDDEN" });
}
