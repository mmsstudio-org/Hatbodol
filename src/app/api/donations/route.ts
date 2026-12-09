// HatBodol — public donor list + optional donor record
// (Batch 2 Step 8, replaces the old TrxID verification flow).
// GET /api/donations — the public donor list: who gave how much.
//   Names are shown as given, or as anonymous when none was given;
//   amounts only when the donor gave one. No phone numbers, no
//   TrxIDs, nothing private ever leaves this endpoint. Newest first,
//   capped at 50. Reading search params keeps the route dynamic.
// POST /api/donations { donorName?, amount? } — anyone may record
//   that they donated. Both fields are optional: an anonymous donor
//   with no amount is still a valid record. Nothing is verified,
//   nothing waits for approval; the record goes straight onto the
//   public list. donorId is linked when signed in.

import { auth } from "@/auth";
import db from "@/lib/db";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(request: Request) {
  void new URL(request.url).searchParams.get("t");
  const rows = await db.donation.findMany({
    include: {
      donor: { select: { firstName: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return Response.json({
    donors: (
      rows as {
        id: string;
        senderName: string | null;
        amount: number | null;
        createdAt: Date;
        donor: { firstName: string | null; name: string | null } | null;
      }[]
    ).map((d) => ({
      id: d.id,
      name: d.senderName || d.donor?.firstName || d.donor?.name || null,
      amount: d.amount,
      createdAt: d.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const donorName =
    typeof body.donorName === "string"
      ? body.donorName.trim().slice(0, 100) || null
      : null;
  const rawAmount = body.amount;
  const amount =
    rawAmount === null || rawAmount === undefined || rawAmount === ""
      ? null
      : Number(rawAmount);
  if (amount !== null && (!Number.isInteger(amount) || amount < 1 || amount > 100000)) {
    return err("Amount must be between ৳1 and ৳100,000", 400);
  }
  try {
    const created = await db.donation.create({
      data: {
        donorId: session?.user?.id ?? null,
        senderName: donorName,
        senderNumber: null,
        trxId: null,
        amount,
        // No verification step exists any more; the record is the
        // public list entry itself.
        status: "VERIFIED",
      },
      select: { id: true, amount: true },
    });
    return Response.json({ ok: true, donation: created }, { status: 201 });
  } catch {
    return err("Could not record the donation", 500);
  }
}
