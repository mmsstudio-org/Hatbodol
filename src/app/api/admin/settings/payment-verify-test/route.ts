// HatBadal — MMS payment verification settings test.
// POST /api/admin/settings/payment-verify-test — technical
// permission only. Sends a dummy transaction server-side and
// returns the typed reason plus the service message for admin
// diagnostics. This raw message never reaches public users.

import { adminSession } from "@/lib/admin-guard";
import {
  getPaymentVerifyConfig,
  verifyPayment,
} from "@/lib/payment-verify";

export async function POST() {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  const config = await getPaymentVerifyConfig();
  if (!config.configured) {
    return Response.json(
      {
        error:
          "পেমেন্ট ভেরিফিকেশন সেট করা নেই। প্রথমে Base URL ও Endpoint path দিন। / Payment verification is not configured. Add the base URL and endpoint path first.",
      },
      { status: 400 },
    );
  }
  const result = await verifyPayment({ txnId: "TEST000000", amount: 1 });
  return Response.json({
    ok: result.ok,
    reason: result.reason,
    message: result.rawMessage,
    httpStatus: result.httpStatus,
  });
}
