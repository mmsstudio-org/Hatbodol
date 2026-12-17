// HatBadal — public support info.
// GET /api/support-info — the admin-configured donation payment
// instructions (BN + EN, stored as Tiptap JSON) and the dynamic
// payment methods list (only entries
// with a number). No monthly cost, no collected total, no meter.
// A method that is not configured never appears. Reading
// searchParams keeps the route dynamic (never prerendered with
// frozen numbers).

import { getDonationMethods } from "@/lib/donation-methods";
import { isPaymentVerificationAvailable } from "@/lib/payment-verify";
import { getSetting } from "@/lib/site-settings";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  void searchParams.get("t");
  const [
    paymentBn,
    paymentEn,
    verifyNoteBn,
    verifyNoteEn,
    methods,
    paymentVerificationAvailable,
  ] = await Promise.all([
    getSetting<string>("BASIC", "donation_payment_bn", ""),
    getSetting<string>("BASIC", "donation_payment_en", ""),
    getSetting<string>("BASIC", "donation_verify_note_bn", ""),
    getSetting<string>("BASIC", "donation_verify_note_en", ""),
    getDonationMethods(),
    isPaymentVerificationAvailable(),
  ]);
  return Response.json({
    paymentBn: paymentBn || null,
    paymentEn: paymentEn || null,
    verifyNoteBn: verifyNoteBn || null,
    verifyNoteEn: verifyNoteEn || null,
    paymentVerificationAvailable,
    methods: methods
      .filter((m) => m.number.trim() !== "")
      .map((m) => ({
        label: m.label,
        number: m.number,
        name: m.name ?? null,
      })),
  });
}
