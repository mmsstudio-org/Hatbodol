// HatBodol — verify or reject one donation.
// PATCH /api/admin/donations/[id] { status: "VERIFIED" | "REJECTED",
//   note? } — Admin / Super Admin. Verifying stamps verifiedAt and
//   the admin, notifies the donor, and writes an audit entry.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession();
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: { status?: unknown; note?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (body.status !== "VERIFIED" && body.status !== "REJECTED") {
    return Response.json(
      { error: "status must be VERIFIED or REJECTED" },
      { status: 400 },
    );
  }
  const note =
    typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
  const donation = await db.donation.findUnique({
    where: { id },
    select: { id: true, donorId: true, trxId: true, amount: true, status: true },
  });
  if (!donation) {
    return Response.json({ error: "donation not found" }, { status: 404 });
  }
  if ((donation as { status: string }).status !== "PENDING") {
    return Response.json(
      { error: "donation is already decided" },
      { status: 400 },
    );
  }
  const d = donation as {
    id: string;
    donorId: string | null;
    trxId: string;
    amount: number;
  };
  const verified = body.status === "VERIFIED";
  await db.donation.update({
    where: { id },
    data: {
      status: body.status as never,
      verifiedAt: verified ? new Date() : null,
      verifiedById: gate.session.user.id,
      note: note || undefined,
    },
  });
  if (verified && d.donorId) {
    await db.notification
      .create({
        data: {
          userId: d.donorId,
          type: "DONATION_VERIFIED",
          titleBn: "আপনার অনুদান যাচাই হয়েছে",
          titleEn: "Your donation was verified",
          bodyBn: `TrxID ${d.trxId} · ৳${d.amount}`,
          bodyEn: `TrxID ${d.trxId} · ৳${d.amount}`,
        },
      })
      .catch(() => undefined);
  }
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: verified ? "donation.verify" : "donation.reject",
      entityType: "Donation",
      entityId: id,
      details: { trxId: d.trxId, amount: d.amount, note: note || null },
    },
  });
  return Response.json({ ok: true, status: body.status });
}
