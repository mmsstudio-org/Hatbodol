// HatBodol — public donor list + TrxID payment-verify record.
// GET /api/donations?page= — the public donor list, 10 per page,
// newest first, capped at the latest 50 records. The shareName flag
// is applied HERE, in the public response only: a donor who chose
// not to share their name shows as null (the page renders
// "নাম প্রকাশে অনিচ্ছুক"). Amount shows ONLY when the record has
// one (legacy rows from before the TrxID flow); new records never
// carry an amount. No phone numbers, no TrxIDs, no emails, nothing
// private ever leaves this endpoint. The admin donations API reads
// DB rows directly and keeps the real name + TrxID + donor email.
// POST /api/donations { trxId, shareName } — records a
//   payment-verify entry. The ONLY thing asked is the TrxID
//   (trimmed, uppercased, at least 6 characters). Amount is never
//   asked and never read from the body. When shareName is true the
//   caller must be signed in (401 otherwise) and the saved name is
//   the account name, never a free-text name; donorId is linked.
//   When false, the record is fully anonymous: donorId null and
//   senderName null, even if the caller is signed in. A TrxID that
//   was already used returns a clear 400, not a bare 500. No real
//   payment-gateway verification happens here; the record goes
//   straight onto the public list with status VERIFIED, and a
//   verification API is integrated later.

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
        createdAt: Date;
        donor: { firstName: string | null; name: string | null } | null;
      }[]
    ).map((d) => ({
      id: d.id,
      name: d.shareName
        ? d.senderName || d.donor?.firstName || d.donor?.name || null
        : null,
      amount: d.amount ?? null,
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
  const trxId =
    typeof body.trxId === "string"
      ? body.trxId.replace(/\s+/g, "").toUpperCase()
      : "";
  if (trxId.length < 6) {
    return err(
      "TrxID দিন (কমপক্ষে ৬ অক্ষর) / Enter the TrxID (at least 6 characters)",
      400,
    );
  }
  const shareName = body.shareName === true;
  if (shareName && !session?.user?.id) {
    return err("নাম জানাতে চাইলে প্রথমে লগইন করুন / Please sign in to share your name", 401);
  }
  // The saved name is the account name, never free text. Anonymous
  // records save no name and no user link at all.
  const accountName = session?.user
    ? (session.user as { firstName?: string | null }).firstName ||
      session.user.name ||
      null
    : null;
  const senderName = shareName ? accountName : null;
  const donorId = shareName ? session?.user?.id ?? null : null;
  // TrxID is @unique: a friendly 400 beats a bare 500, and the
  // pre-check keeps the common duplicate path out of the catch.
  const existing = await db.donation.findUnique({ where: { trxId } });
  if (existing) {
    return err(
      "এই TrxID দিয়ে আগেই ভেরিফাই করা হয়েছে / This TrxID has already been verified",
      400,
    );
  }
  try {
    const created = await db.donation.create({
      // shareName / shareAmount are in prisma/schema.prisma; the
      // generated client in this VM predates them, so the data
      // object is cast the same way other libs cast new fields.
      data: {
        donorId,
        senderName,
        senderNumber: null,
        trxId,
        amount: null,
        shareName,
        shareAmount: true,
        // No verification step exists yet; the record is the
        // public list entry itself.
        status: "VERIFIED",
      } as never,
      select: { id: true, trxId: true },
    });
    return Response.json({ ok: true, donation: created }, { status: 201 });
  } catch (e) {
    // Race with the pre-check above: the same unique constraint.
    const code = (e as { code?: unknown } | null)?.code;
    if (code === "P2002") {
      return err(
        "এই TrxID দিয়ে আগেই ভেরিফাই করা হয়েছে / This TrxID has already been verified",
        400,
      );
    }
    return err("Could not record the donation", 500);
  }
}
