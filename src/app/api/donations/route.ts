// HatBodol — donation submission (Phase 5).
// POST /api/donations { senderNumber, trxId, amount, senderName? } —
//   anyone can submit (donorId is linked when signed in). Creates a
//   PENDING donation for admin verification; nothing is marked
//   collected until an admin verifies it.

import { auth } from "@/auth";
import db from "@/lib/db";
import { normalizePhone } from "@/lib/phone";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const session = await auth();
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const senderNumber = normalizePhone(
    typeof body.senderNumber === "string" ? body.senderNumber : "",
  );
  const trxId =
    typeof body.trxId === "string" ? body.trxId.trim().toUpperCase() : "";
  const amount = Number(body.amount);
  const senderName =
    typeof body.senderName === "string"
      ? body.senderName.trim().slice(0, 100)
      : null;
  if (!senderNumber) return err("Valid bKash number is required", 400);
  if (!/^[A-Z0-9]{10}$/.test(trxId)) {
    return err("TrxID must be 10 characters", 400);
  }
  if (!Number.isInteger(amount) || amount < 10 || amount > 100000) {
    return err("Amount must be between ৳10 and ৳100,000", 400);
  }
  try {
    const created = await db.donation.create({
      data: {
        donorId: session?.user?.id ?? null,
        senderName: senderName || null,
        senderNumber,
        trxId,
        amount,
        status: "PENDING",
      },
      select: { id: true, trxId: true, amount: true },
    });
    return Response.json({ ok: true, donation: created }, { status: 201 });
  } catch (e) {
    const msg = (e as Error).message ?? "";
    if (msg.includes("Unique constraint") || msg.includes("trxId")) {
      return err("This TrxID was already submitted", 409);
    }
    return err("Could not submit the donation", 500);
  }
}
