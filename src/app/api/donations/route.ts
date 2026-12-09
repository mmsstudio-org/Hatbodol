// HatBodol — public donor list + payment-verify record.
// GET /api/donations?page= — the public donor list, 10 per page,
// newest first, capped at the latest 50 records. The share flags
// are applied HERE, in the public response only: a donor who chose
// not to share their name shows as null (the page renders
// "নাম প্রকাশে অনিচ্ছুক"), and a hidden amount shows as null.
// No phone numbers, no TrxIDs, nothing private ever leaves this
// endpoint. The admin donations API reads DB rows directly and
// keeps the real name + amount.
// POST /api/donations { amount, shareName, shareAmount } — records
//   a payment-verify entry. Amount is REQUIRED (integer 1–100000).
//   When shareName is true the caller must be signed in (401
//   otherwise) and the saved name is the account name, never a
//   free-text name. When false, no name is saved. donorId is linked
//   when signed in. No real payment-gateway verification happens
//   here; the record goes straight onto the public list with
//   status VERIFIED, and a verification API is integrated later.

import { auth } from "@/auth";
import db from "@/lib/db";

const PER_PAGE = 10;
const MAX_TOTAL = 50;

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawPage = Number(searchParams.get("page") ?? "1");
  const totalCount = await db.donation.count();
  const total = Math.min(totalCount, MAX_TOTAL);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Number.isFinite(rawPage)
    ? Math.min(Math.max(1, Math.floor(rawPage)), totalPages)
    : 1;
  const rows = await db.donation.findMany({
    include: {
      donor: { select: { firstName: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PER_PAGE,
    // Never read past the latest 50, even on the last page.
    take: Math.max(0, Math.min(PER_PAGE, MAX_TOTAL - (page - 1) * PER_PAGE)),
  });
  return Response.json({
    donors: (
      rows as {
        id: string;
        senderName: string | null;
        amount: number | null;
        shareName: boolean;
        shareAmount: boolean;
        createdAt: Date;
        donor: { firstName: string | null; name: string | null } | null;
      }[]
    ).map((d) => ({
      id: d.id,
      name: d.shareName
        ? d.senderName || d.donor?.firstName || d.donor?.name || null
        : null,
      amount: d.shareAmount ? d.amount : null,
      createdAt: d.createdAt.toISOString(),
    })),
    page,
    totalPages,
    total,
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
  const rawAmount = body.amount;
  const amount =
    rawAmount === null || rawAmount === undefined || rawAmount === ""
      ? null
      : Number(rawAmount);
  if (amount === null || !Number.isInteger(amount) || amount < 1 || amount > 100000) {
    return err("Amount is required and must be between ৳1 and ৳100,000", 400);
  }
  const shareName = body.shareName !== false;
  const shareAmount = body.shareAmount !== false;
  if (shareName && !session?.user?.id) {
    return err("Please sign in to share your name", 401);
  }
  // The saved name is the account name, never free text. Anonymous
  // records save no name at all.
  const accountName = session?.user
    ? (session.user as { firstName?: string | null }).firstName ||
      session.user.name ||
      null
    : null;
  const senderName = shareName ? accountName : null;
  try {
    const created = await db.donation.create({
      // shareName / shareAmount are in prisma/schema.prisma; the
      // generated client in this VM predates them, so the data
      // object is cast the same way other libs cast new fields.
      data: {
        donorId: session?.user?.id ?? null,
        senderName,
        senderNumber: null,
        trxId: null,
        amount,
        shareName,
        shareAmount,
        // No verification step exists yet; the record is the
        // public list entry itself.
        status: "VERIFIED",
      } as never,
      select: { id: true, amount: true },
    });
    return Response.json({ ok: true, donation: created }, { status: 201 });
  } catch {
    return err("Could not record the donation", 500);
  }
}
