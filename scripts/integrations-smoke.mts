// HatBodol — payment verification + Relay SMS response mapping
// smoke test. Mock payloads only; this never calls the real APIs.
// Run: npx tsx scripts/integrations-smoke.mts

import { mapPaymentVerifyResponse } from "@/lib/payment-verify";
import { mapSendBulkSmsResponse, mapSendSmsResponse } from "@/lib/sms";

let checks = 0;
function expect(actual: unknown, expected: unknown, label: string) {
  checks += 1;
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

expect(
  mapPaymentVerifyResponse(200, {
    success: true,
    message: "Transaction verified and redeemed successfully.",
    data: { txn: "DGM9LRKWL3" },
  }).reason,
  "verified",
  "payment success",
);
expect(
  mapPaymentVerifyResponse(200, {
    success: false,
    message: "This transaction ID has already been redeemed.",
  }).reason,
  "already_redeemed",
  "payment already redeemed",
);
expect(
  mapPaymentVerifyResponse(200, {
    success: false,
    message:
      "This coupon is not valid for this service, it's purchased for another one.",
  }).reason,
  "wrong_service",
  "payment wrong service",
);
expect(
  mapPaymentVerifyResponse(401, {
    success: false,
    message: "Unauthorized: invalid or inactive API key",
  }).reason,
  "unavailable",
  "payment auth failure",
);
expect(
  mapPaymentVerifyResponse(502, null).reason,
  "unavailable",
  "payment non-JSON upstream",
);
expect(
  mapPaymentVerifyResponse(400, {
    success: false,
    message: "Transaction not found.",
  }).reason,
  "invalid",
  "payment invalid transaction",
);

expect(
  mapSendSmsResponse(200, {
    success: true,
    message: "SMS processed successfully",
    messageId: "message-1",
    status: "sent",
  }).reason,
  "sent",
  "single SMS success",
);
expect(
  mapSendSmsResponse(401, {
    success: false,
    message: "Unauthorized: invalid or inactive API key",
  }).reason,
  "unavailable",
  "single SMS auth failure",
);
const bulk = mapSendBulkSmsResponse(
  200,
  {
    success: true,
    message: "SMS processed successfully",
    totalRecipients: 2,
    successCount: 2,
    failedCount: 0,
    messages: [
      { id: "1", recipient: "01686999844", status: "sent" },
      { id: "2", recipient: "01725005722", status: "sent" },
    ],
  },
  2,
);
expect(bulk.reason, "sent", "bulk SMS success");
expect(bulk.successCount, 2, "bulk SMS success count");
expect(bulk.messages.length, 2, "bulk SMS messages");

console.log(`Integrations smoke test passed (${checks} checks).`);
