// HatBodol — payment verification + Relay SMS response mapping
// smoke test. Mock payloads only; this never calls the real APIs.
// Run: npx tsx scripts/integrations-smoke.mts

import {
  buildPaymentVerifyBody,
  mapPaymentVerifyResponse,
} from "@/lib/payment-verify";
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

// Request body: pkg always sent, donor identity only when sharing.
const shareOn = buildPaymentVerifyBody(
  {
    txnId: "9H4K2LMQ1A",
    amount: 100,
    donorNote: "Donor: রাফি <rafi@example.com>",
  },
  { pkg: "", note: "" },
);
expect(shareOn.pkg, "HatBodol", "pkg defaults to project name");
expect(shareOn.amount, 100, "amount always in body");
expect(shareOn.note, "Donor: রাফি <rafi@example.com>", "donor note when sharing");
const shareOnAdminNote = buildPaymentVerifyBody(
  {
    txnId: "9H4K2LMQ1A",
    amount: 100,
    donorNote: "Donor: রাফি <rafi@example.com>",
  },
  { pkg: "HatBodol", note: "Support donation" },
);
expect(
  shareOnAdminNote.note,
  "Donor: রাফি <rafi@example.com> | Support donation",
  "admin note appended after donor identity",
);
const shareOff = buildPaymentVerifyBody(
  { txnId: "9H4K2LMQ1A", amount: 100, donorNote: null },
  { pkg: "", note: "" },
);
expect(shareOff.pkg, "HatBodol", "pkg sent when anonymous too");
expect("note" in shareOff, false, "no note when anonymous and no admin note");
const shareOffAdminNote = buildPaymentVerifyBody(
  { txnId: "9H4K2LMQ1A", amount: 100, donorNote: null },
  { pkg: "CustomProject", note: "Support donation" },
);
expect(shareOffAdminNote.pkg, "CustomProject", "configured pkg wins");
expect(shareOffAdminNote.note, "Support donation", "admin note only when anonymous");

console.log(`Integrations smoke test passed (${checks} checks).`);
