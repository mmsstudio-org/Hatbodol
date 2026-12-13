// HatBodol — public donor list + TrxID payment-verify record.
// GET /api/donations?page= — the public donor list, 10 per page,
// newest first, capped at the latest 50 records. The shareName flag
// is applied HERE, in the public response only: a donor who chose
// not to share their name shows as null (the page renders
// "নাম প্রকাশে অনিচ্ছুক"). No amounts, no phone numbers, no
// TrxIDs, no emails, nothing
// private ever leaves this endpoint. The admin donations API reads
// DB rows directly and keeps the real name + TrxID + donor email.
// POST /api/donations { trxId, amount, shareName } — records a
//   payment-verify entry. TrxID is trimmed, uppercased and at
//   least 6 characters. Amount is always required (positive
//   integer). STRICT: a record is saved ONLY after the backend
//   payment verification API confirms success. No API success,
//   nothing saved; there is no unverified save path. When
//   verification is disabled or not configured, this endpoint
//   refuses and saves nothing. Raw API messages never reach the
//   client. When shareName is
//   true the caller must be signed in (401 otherwise), the saved
//   name is the account name, never a free-text name, donorId is
//   linked, and the verification API note carries
//   "Donor: <name> <<email>>". When false, the record is fully
//   anonymous: donorId null and senderName null, even if the
//   caller is signed in, and no identity goes in the note. A TrxID
//   that was already used returns a clear 400, not a bare 500,
//   checked before any external call. On API success the record
//   is saved VERIFIED with amount (admin-only, never public) and
//   verifiedAt stamped.

import { auth } from "@/auth";
import db from "@/lib/db";
import {
  getPaymentVerifyConfig,
  shouldSaveVerifiedDonation,
  verifyPayment,
  type PaymentVerifyReason,
} from "@/lib/payment-verify";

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
        shareName: boolean;
        createdAt: Date;
        donor: { firstName: string | null; name: string | null } | null;
      }[]
    ).map((d) => ({
      id: d.id,
      name: d.shareName
        ? d.senderName || d.donor?.firstName || d.donor?.name || null
        : null,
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
  const rawAmount =
    typeof body.amount === "number"
      ? body.amount
      : typeof body.amount === "string" && body.amount.trim()
        ? Number(body.amount)
        : NaN;
  const amount =
    Number.isInteger(rawAmount) && rawAmount > 0 && rawAmount <= 1_000_000
      ? rawAmount
      : null;
  if (amount === null) {
    return err(
      "কত টাকা পাঠিয়েছেন তা দিন (ধনাত্মক সংখ্যা) / Enter how much you paid (a positive amount)",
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
  // Identity for the verification API note, only when the donor
  // agreed to share. Email is saved in our system through the
  // account link and is never public.
  const donorEmail = shareName ? session?.user?.email?.trim() || null : null;
  const donorNote = shareName
    ? accountName && donorEmail
      ? `Donor: ${accountName} <${donorEmail}>`
      : accountName
        ? `Donor: ${accountName}`
        : donorEmail
          ? `Donor: <${donorEmail}>`
          : null
    : null;
  // TrxID is @unique: a friendly 400 beats a bare 500, and the
  // pre-check keeps the common duplicate path out of the catch.
  const existing = await db.donation.findUnique({ where: { trxId } });
  if (existing) {
    return err(
      "এই TrxID দিয়ে আগেই ভেরিফাই করা হয়েছে / This TrxID has already been verified",
      400,
    );
  }
  // Strict gate: disabled or unconfigured verification never
  // fake-verifies and never saves. The public wording stays
  // neutral; it never hints at an admin or setup state.
  const config = await getPaymentVerifyConfig();
  if (!config.enabled || !config.configured) {
    return err(
      "এই মুহূর্তে অনলাইন ভেরিফিকেশন সম্পন্ন করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন। / Online verification could not be completed right now. Please try again after a while.",
      503,
    );
  }
  const result = await verifyPayment({
    txnId: trxId,
    amount,
    donorNote,
  });
  if (!shouldSaveVerifiedDonation(result)) {
    const messages: Record<
      Exclude<PaymentVerifyReason, "verified">,
      [string, number]
    > = {
      already_redeemed: [
        "এই TrxID আগেই ব্যবহার করা হয়েছে। নতুন পেমেন্টের TrxID দিন। / This TrxID has already been used. Please enter the TrxID of a new payment.",
        400,
      ],
      wrong_service: [
        "এই পেমেন্টটি এই সার্ভিসের জন্য নয়। যেখানে পেমেন্ট করেছেন, সেখানেই এটি ব্যবহার করুন। / This payment is not for this service. Please use it where you made the payment.",
        400,
      ],
      invalid: [
        "এই Transaction ID-এর কোনো পেমেন্ট রেকর্ড পাওয়া যায়নি। TrxID ও টাকার পরিমাণ মিলিয়ে দেখুন। পেমেন্ট পৌঁছাতে কিছুটা সময় লাগতে পারে, তাই কিছুক্ষণ পরে আবার চেষ্টা করুন। / No payment record was found for this Transaction ID. Please check the TrxID and the amount. The payment may take a little time to arrive, so please try again after a while.",
        400,
      ],
      unavailable: [
        "এই মুহূর্তে অনলাইন ভেরিফিকেশন সম্পন্ন করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন। / Online verification could not be completed right now. Please try again after a while.",
        503,
      ],
    };
    const reason = result.reason === "verified" ? "invalid" : result.reason;
    const [message, status] = messages[reason];
    return err(message, status);
  }
  const verifiedAt = new Date();
  try {
    const created = await db.donation.create({
      data: {
        donorId,
        senderName,
        amount,
        trxId,
        shareName,
        status: "VERIFIED",
        verifiedAt,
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
