// POST /api/tutors/me/pay { packageId, trxId?, amount? }
// Fee payment for a tutor package. Paid packages verify through
// the existing backend payment API only (TrxID + amount); a
// payment record is written ONLY after API success. A price-0
// package is a free promo, claimable once per user. Success
// activates/extends expiry (banked until verification approval
// when the profile is not verified yet).
import { after } from "next/server";
import db from "@/lib/db";
import { guardJsonMutation } from "@/lib/request-guard";
import {
  getPaymentVerifyConfig,
  shouldSaveVerifiedDonation,
  verifyPayment,
  type PaymentVerifyReason,
} from "@/lib/payment-verify";
import {
  tutorErr,
  tutorModuleGate,
  tutorRateLimit,
  tutorSessionUser,
} from "@/lib/tutor-api";
import {
  auditTutor,
  extendTutorAccess,
  getTutorPackages,
  notifyMatchesForTutor,
} from "@/lib/tutors";

export async function POST(request: Request) {
  const guard = guardJsonMutation(request);
  if (guard) return guard;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const user = await tutorSessionUser();
  if (!user) return tutorErr("Unauthorized", 401);
  const limited = await tutorRateLimit(request, user.id);
  if (limited) return limited;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return tutorErr("Invalid JSON", 400);
  }
  const profile = await db.tutorProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, status: true },
  });
  if (!profile)
    return tutorErr("আগে টিউটর প্রোফাইল তৈরি করুন / Create your tutor profile first", 400);
  const profileId = (profile as { id: string }).id;
  if ((profile as { status: string }).status === "SUSPENDED")
    return tutorErr("প্রোফাইল বন্ধ আছে / This profile is suspended", 403);
  const packages = await getTutorPackages();
  const pkg =
    packages.find((p) => p.id && p.id === body.packageId) ??
    packages.find((p) => p.days === Number(body.packageDays));
  if (!pkg) return tutorErr("প্যাকেজ বেছে নিন / Choose a package", 400);

  if (pkg.price === 0) {
    const claimed = await db.tutorPayment.findFirst({
      where: { userId: user.id, kind: "FREE_PROMO" },
      select: { id: true },
    });
    if (claimed)
      return tutorErr(
        "ফ্রি প্যাকেজ একবারই নেওয়া যায় / The free package can be claimed once",
        400,
      );
    await db.tutorPayment.create({
      data: {
        userId: user.id,
        tutorProfileId: profileId,
        amount: 0,
        packageDays: pkg.days,
        packagePrice: 0,
        kind: "FREE_PROMO",
        verifiedAt: new Date(),
      },
    });
    const result = await extendTutorAccess(profileId, pkg.days);
    await auditTutor(user.id, "tutor.payment", "TutorProfile", profileId, {
      kind: "FREE_PROMO",
      days: pkg.days,
    });
    after(async () => {
      await notifyMatchesForTutor(profileId);
    });
    return Response.json({
      ok: true,
      expiresAt: result.expiresAt.toISOString(),
      status: result.status,
    });
  }

  const trxId =
    typeof body.trxId === "string"
      ? body.trxId.replace(/\s+/g, "").toUpperCase()
      : "";
  if (trxId.length < 6)
    return tutorErr("TrxID দিন (কমপক্ষে ৬ অক্ষর) / Enter the TrxID (at least 6 characters)", 400);
  const amount = Math.floor(Number(body.amount));
  if (!Number.isFinite(amount) || amount <= 0)
    return tutorErr("কত টাকা পাঠিয়েছেন তা দিন / Enter how much you paid", 400);
  if (amount < pkg.price)
    return tutorErr(
      `এই প্যাকেজের ফি ${pkg.price} টাকা। পুরো টাকা পাঠিয়ে TrxID দিন। / This package costs ${pkg.price} taka. Please pay in full.`,
      400,
    );
  const [usedTutor, usedDonation] = await Promise.all([
    db.tutorPayment.findUnique({ where: { trxId }, select: { id: true } }),
    db.donation.findUnique({ where: { trxId }, select: { id: true } }),
  ]);
  if (usedTutor || usedDonation)
    return tutorErr("এই TrxID আগেই ব্যবহার করা হয়েছে / This TrxID has already been used", 400);
  const config = await getPaymentVerifyConfig();
  if (!config.enabled || !config.configured)
    return tutorErr(
      "এই মুহূর্তে অনলাইন ভেরিফিকেশন সম্পন্ন করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন। / Online verification could not be completed right now. Please try again after a while.",
      503,
    );
  const donorNote =
    user.name && user.email
      ? `Tutor: ${user.name} <${user.email}>`
      : user.name
        ? `Tutor: ${user.name}`
        : null;
  const result = await verifyPayment({ txnId: trxId, amount, donorNote });
  if (!shouldSaveVerifiedDonation(result)) {
    const messages: Record<Exclude<PaymentVerifyReason, "verified">, [string, number]> = {
      already_redeemed: [
        "এই TrxID আগেই ব্যবহার করা হয়েছে। নতুন পেমেন্টের TrxID দিন। / This TrxID has already been used. Please enter the TrxID of a new payment.",
        400,
      ],
      wrong_service: [
        "এই পেমেন্টটি এই সার্ভিসের জন্য নয়। / This payment is not for this service.",
        400,
      ],
      invalid: [
        "এই Transaction ID-এর কোনো পেমেন্ট রেকর্ড পাওয়া যায়নি। TrxID ও টাকার পরিমাণ মিলিয়ে দেখুন। পেমেন্ট পৌঁছাতে কিছুটা সময় লাগতে পারে, তাই কিছুক্ষণ পরে আবার চেষ্টা করুন। / No payment record was found for this Transaction ID. Please check the TrxID and the amount, then try again after a while.",
        400,
      ],
      unavailable: [
        "এই মুহূর্তে অনলাইন ভেরিফিকেশন সম্পন্ন করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন। / Online verification could not be completed right now. Please try again after a while.",
        503,
      ],
    };
    const reason = result.reason === "verified" ? "invalid" : result.reason;
    const [message, status] = messages[reason];
    return tutorErr(message, status);
  }
  try {
    await db.tutorPayment.create({
      data: {
        userId: user.id,
        tutorProfileId: profileId,
        trxId,
        amount,
        packageDays: pkg.days,
        packagePrice: pkg.price,
        kind: "PAID",
        verifiedAt: new Date(),
      },
    });
  } catch (e) {
    if ((e as { code?: unknown } | null)?.code === "P2002")
      return tutorErr("এই TrxID আগেই ব্যবহার করা হয়েছে / This TrxID has already been used", 400);
    return tutorErr("পেমেন্ট রেকর্ড করা যায়নি / Could not record the payment", 500);
  }
  const extended = await extendTutorAccess(profileId, pkg.days);
  await auditTutor(user.id, "tutor.payment", "TutorProfile", profileId, {
    kind: "PAID",
    days: pkg.days,
    amount,
  });
  after(async () => {
    await notifyMatchesForTutor(profileId);
  });
  return Response.json({
    ok: true,
    expiresAt: extended.expiresAt.toISOString(),
    status: extended.status,
  });
}
