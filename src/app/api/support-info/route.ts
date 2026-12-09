// HatBodol — public support info (Batch 2 Step 8).
// GET /api/support-info — the admin-configured donation payment
// instructions text (BN + EN) and the payment numbers that are
// actually set (bKash / Nagad). No monthly cost, no collected
// total, no meter: the cost meter was removed entirely. A number
// that is not configured comes back null, so the page only shows
// what the admin has actually set. Reading searchParams keeps the
// route dynamic (never prerendered with frozen numbers).

import { getSetting } from "@/lib/site-settings";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  void searchParams.get("t");
  const [
    paymentBn,
    paymentEn,
    bkashNumber,
    bkashName,
    nagadNumber,
    nagadName,
  ] = await Promise.all([
    getSetting<string>("BASIC", "donation_payment_bn", ""),
    getSetting<string>("BASIC", "donation_payment_en", ""),
    getSetting<string>("TECHNICAL", "bkash_number", ""),
    getSetting<string>("TECHNICAL", "bkash_account_name", ""),
    getSetting<string>("TECHNICAL", "nagad_number", ""),
    getSetting<string>("TECHNICAL", "nagad_account_name", ""),
  ]);
  return Response.json({
    paymentBn: paymentBn || null,
    paymentEn: paymentEn || null,
    bkashNumber: bkashNumber || null,
    bkashAccountName: bkashName || null,
    nagadNumber: nagadNumber || null,
    nagadAccountName: nagadName || null,
  });
}
