// HatBodol — payment verification + Relay SMS response mapping
// smoke test. Mock payloads only; this never calls the real APIs.
// Run: npx tsx scripts/integrations-smoke.mts

import {
  authorizationHeaderValue,
  joinIntegrationUrl,
  normalizeBearerKey,
} from "@/lib/integration-url";
import {
  buildPaymentVerifyBody,
  buildPaymentVerifyHeaders,
  mapPaymentVerifyResponse,
  parsePaymentVerifyPayload,
  paymentVerifyTransportFailure,
  shouldSaveVerifiedDonation,
} from "@/lib/payment-verify";
import { mapSendBulkSmsResponse, mapSendSmsResponse } from "@/lib/sms";

let checks = 0;
function expect(actual: unknown, expected: unknown, label: string) {
  checks += 1;
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

// Payment mapping. The API answers business failures as
// HTTP 400 with a structured success:false body, so the body
// decides the reason, not the status alone. Only a verified
// result may save a donation; every failure saves nothing.
const verified = mapPaymentVerifyResponse(200, {
  success: true,
  message: "Transaction verified and redeemed successfully.",
  data: { txn: "DGM9LRKWL3" },
});
expect(verified.reason, "verified", "payment 200 success");
expect(verified.ok, true, "payment 200 success ok");
expect(shouldSaveVerifiedDonation(verified), true, "save only on verified");

const alreadyRedeemed400 = mapPaymentVerifyResponse(400, {
  success: false,
  message: "This transaction ID has already been redeemed.",
});
expect(alreadyRedeemed400.reason, "already_redeemed", "payment 400 already redeemed");
expect(alreadyRedeemed400.ok, false, "payment 400 already redeemed not ok");
expect(alreadyRedeemed400.httpStatus, 400, "payment 400 status kept for admin");
expect(
  alreadyRedeemed400.rawMessage,
  "This transaction ID has already been redeemed.",
  "payment raw message kept for admin",
);
expect(
  shouldSaveVerifiedDonation(alreadyRedeemed400),
  false,
  "already redeemed saves nothing",
);

const wrongService400 = mapPaymentVerifyResponse(400, {
  success: false,
  message:
    "This coupon is not valid for this service, it's purchased for another one. Please use it where you purchased it.",
});
expect(wrongService400.reason, "wrong_service", "payment 400 wrong service");
expect(wrongService400.ok, false, "payment 400 wrong service not ok");
expect(shouldSaveVerifiedDonation(wrongService400), false, "wrong service saves nothing");

const notFound400 = mapPaymentVerifyResponse(400, {
  success: false,
  message: "Transaction not found.",
});
expect(notFound400.reason, "invalid", "payment 400 other failure is no-record");
expect(notFound400.ok, false, "payment 400 other failure not ok");
expect(shouldSaveVerifiedDonation(notFound400), false, "no-record saves nothing");

expect(
  mapPaymentVerifyResponse(400, {
    success: false,
    message: "Amount does not match the transaction amount.",
  }).reason,
  "invalid",
  "payment 400 amount mismatch is no-record",
);
expect(
  mapPaymentVerifyResponse(404, {
    success: false,
    message: "Transaction not found.",
  }).reason,
  "invalid",
  "payment 404 structured business failure is no-record",
);
expect(
  mapPaymentVerifyResponse(403, {
    success: false,
    message: "Amount does not match the transaction amount.",
  }).reason,
  "invalid",
  "payment 403 structured business failure is no-record",
);
expect(
  mapPaymentVerifyResponse(200, {
    success: false,
    message: "This transaction ID has already been redeemed.",
  }).reason,
  "already_redeemed",
  "payment 200 already redeemed still specific",
);

// True transport / config problems stay unavailable.
expect(
  mapPaymentVerifyResponse(500, {
    success: false,
    message: "Internal server error.",
  }).reason,
  "unavailable",
  "payment 500 is unavailable",
);
expect(
  mapPaymentVerifyResponse(502, null).reason,
  "unavailable",
  "payment non-JSON upstream",
);
expect(
  mapPaymentVerifyResponse(
    200,
    parsePaymentVerifyPayload("<html>Bad gateway</html>"),
  ).reason,
  "unavailable",
  "payment unparseable body is unavailable",
);
expect(parsePaymentVerifyPayload(""), null, "payment empty body parses null");
expect(
  mapPaymentVerifyResponse(401, {
    success: false,
    message: "Unauthorized: invalid or inactive API key",
  }).reason,
  "unavailable",
  "payment auth failure",
);
expect(
  mapPaymentVerifyResponse(403, { success: false, message: "Forbidden" })
    .reason,
  "unavailable",
  "payment 403 forbidden is unavailable",
);
expect(
  mapPaymentVerifyResponse(404, { success: false, message: "Route not found" })
    .reason,
  "unavailable",
  "payment 404 route problem is unavailable",
);
expect(
  mapPaymentVerifyResponse(404, { message: "Not Found" }).reason,
  "unavailable",
  "payment 404 framework body is unavailable",
);
expect(
  mapPaymentVerifyResponse(400, {
    success: true,
    message: "Transaction verified and redeemed successfully.",
  }).reason,
  "unavailable",
  "payment success flag on error status never verifies",
);
const transport = paymentVerifyTransportFailure(
  "Payment verification service could not be reached.",
);
expect(transport.reason, "unavailable", "payment network failure is unavailable");
expect(transport.ok, false, "payment network failure not ok");
expect(transport.httpStatus, null, "payment network failure has no status");
expect(shouldSaveVerifiedDonation(transport), false, "transport failure saves nothing");

// Body parsing reads JSON at any status and unwraps a
// double-encoded body once.
const parsed400 = parsePaymentVerifyPayload(
  JSON.stringify({
    success: false,
    message: "This transaction ID has already been redeemed.",
  }),
);
expect(
  mapPaymentVerifyResponse(400, parsed400).reason,
  "already_redeemed",
  "payment parsed 400 body maps specific",
);
const doubleEncoded = parsePaymentVerifyPayload(
  JSON.stringify(
    JSON.stringify({ success: true, message: "Transaction verified." }),
  ),
);
expect(
  mapPaymentVerifyResponse(200, doubleEncoded).reason,
  "verified",
  "payment double-encoded success body",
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

// Request construction: URL joining must hit the documented
// endpoint exactly once, however the admin pasted base + path.
expect(
  joinIntegrationUrl("https://api.example.com", "/api/v2/purchase-verify"),
  "https://api.example.com/api/v2/purchase-verify",
  "url base + path",
);
expect(
  joinIntegrationUrl("https://api.example.com/", "api/v2/purchase-verify"),
  "https://api.example.com/api/v2/purchase-verify",
  "url trailing slash base, bare path",
);
expect(
  joinIntegrationUrl(
    "https://api.example.com/api/v2/purchase-verify",
    "/api/v2/purchase-verify",
  ),
  "https://api.example.com/api/v2/purchase-verify",
  "url full endpoint as base is not duplicated",
);
expect(
  joinIntegrationUrl(
    "https://api.example.com/api/v2/purchase-verify/",
    "api/v2/purchase-verify",
  ),
  "https://api.example.com/api/v2/purchase-verify",
  "url full endpoint as base with trailing slash",
);
expect(
  joinIntegrationUrl("https://api.example.com/api/v2", "/v2/purchase-verify"),
  "https://api.example.com/api/v2/purchase-verify",
  "url partial overlap kept once",
);
expect(
  joinIntegrationUrl("https://api.example.com/api/v2/purchase-verify", ""),
  "https://api.example.com/api/v2/purchase-verify",
  "url full endpoint base with empty path",
);
expect(
  joinIntegrationUrl("", "https://api.example.com/api/v2/purchase-verify"),
  "https://api.example.com/api/v2/purchase-verify",
  "url full endpoint in path with empty base",
);
expect(
  joinIntegrationUrl("api.example.com", "/api/v2/purchase-verify"),
  "https://api.example.com/api/v2/purchase-verify",
  "url schemeless base reads as https",
);
expect(
  joinIntegrationUrl("https://api.example.com//", "//api//v2/purchase-verify"),
  "https://api.example.com/api/v2/purchase-verify",
  "url duplicate slashes collapse",
);
expect(
  joinIntegrationUrl("https://api.example.com", ""),
  null,
  "url bare origin is not configured",
);
expect(joinIntegrationUrl("", ""), null, "url empty is not configured");
expect(
  joinIntegrationUrl("/api/v2", "/purchase-verify"),
  null,
  "url relative base is not configured",
);
// SMS shapes through the same helper: normal join unchanged, a
// duplicated endpoint path still collapses to one.
expect(
  joinIntegrationUrl("https://relay.example.com", "/api/v1/send-sms"),
  "https://relay.example.com/api/v1/send-sms",
  "sms url base + path unchanged",
);
expect(
  joinIntegrationUrl(
    "https://relay.example.com/api/v1/send-sms",
    "/api/v1/send-sms",
  ),
  "https://relay.example.com/api/v1/send-sms",
  "sms url full endpoint as base is not duplicated",
);

// Headers: a pasted "Bearer " prefix is never doubled, and no
// Authorization header is sent without a usable key.
expect(normalizeBearerKey("  abc123  "), "abc123", "bearer trims");
expect(normalizeBearerKey("Bearer abc123"), "abc123", "bearer prefix stripped");
expect(normalizeBearerKey("bearer  abc123"), "abc123", "bearer prefix case");
expect(
  authorizationHeaderValue("Bearer abc123"),
  "Bearer abc123",
  "authorization header not doubled",
);
expect(authorizationHeaderValue(""), null, "authorization header absent");
expect(authorizationHeaderValue("Bearer "), null, "authorization prefix only");
const headersWithKey = buildPaymentVerifyHeaders("Bearer abc123");
expect(headersWithKey["Content-Type"], "application/json", "header content type");
expect(headersWithKey.Accept, "application/json", "header accept");
expect(headersWithKey.Authorization, "Bearer abc123", "header authorization");
expect(
  "Authorization" in buildPaymentVerifyHeaders(""),
  false,
  "no authorization header without key",
);

console.log(`Integrations smoke test passed (${checks} checks).`);
