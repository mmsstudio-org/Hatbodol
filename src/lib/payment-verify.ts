// HatBadal — MMS payment verification, server-side only.
//
// The Super Admin configures the base URL, endpoint path, optional
// bearer key, optional package/project name and optional note in
// Site Settings. The pkg field always carries the project name:
// the configured value, or "HatBadal" when the admin left it empty.
// (TECHNICAL). Nothing is prefilled and no credential or raw API
// message is ever sent to a public client. Callers map the typed
// reason to a friendly message; rawMessage exists only so the
// admin settings test can show what the service answered.

import {
  authorizationHeaderValue,
  joinIntegrationUrl,
  normalizeBearerKey,
} from "@/lib/integration-url";
import { getSecretSetting, getSetting, toBool } from "@/lib/site-settings";

export type PaymentVerifyReason =
  | "verified"
  | "already_redeemed"
  | "wrong_service"
  | "invalid"
  | "unavailable";

export interface PaymentVerifyResult {
  ok: boolean;
  reason: PaymentVerifyReason;
  /** Admin diagnostics only. Never show this to public users. */
  rawMessage: string | null;
  httpStatus: number | null;
}

export interface PaymentVerifyConfig {
  enabled: boolean;
  baseUrl: string;
  path: string;
  bearerKey: string;
  pkg: string;
  note: string;
  configured: boolean;
}

export async function getPaymentVerifyConfig(): Promise<PaymentVerifyConfig> {
  const [enabled, baseUrl, path, bearerKey, pkg, note] = await Promise.all([
    getSetting<unknown>("TECHNICAL", "payment_verify_enabled", false),
    getSetting<string>("TECHNICAL", "payment_verify_base_url", ""),
    getSetting<string>("TECHNICAL", "payment_verify_path", ""),
    getSecretSetting("TECHNICAL", "payment_verify_bearer_key", ""),
    getSetting<string>("TECHNICAL", "payment_verify_pkg", ""),
    getSetting<string>("TECHNICAL", "payment_verify_note", ""),
  ]);
  const cleanBaseUrl = String(baseUrl ?? "").trim();
  const cleanPath = String(path ?? "").trim();
  return {
    enabled: toBool(enabled),
    baseUrl: cleanBaseUrl,
    path: cleanPath,
    bearerKey: normalizeBearerKey(bearerKey),
    pkg: String(pkg ?? "").trim(),
    note: String(note ?? "").trim(),
    configured: joinIntegrationUrl(cleanBaseUrl, cleanPath) !== null,
  };
}

export async function isPaymentVerificationEnabled(): Promise<boolean> {
  return toBool(
    await getSetting<unknown>("TECHNICAL", "payment_verify_enabled", false),
  );
}

/** Verification can actually run: enabled AND base URL + path set.
 * The support page and the donations endpoint both refuse to
 * fake-verify when this is false; nothing is saved. */
export async function isPaymentVerificationAvailable(): Promise<boolean> {
  const config = await getPaymentVerifyConfig();
  return config.enabled && config.configured;
}

function recordOf(payload: unknown): Record<string, unknown> | null {
  return payload !== null &&
    typeof payload === "object" &&
    !Array.isArray(payload)
    ? (payload as Record<string, unknown>)
    : null;
}

function stringOf(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** The API message wherever the service puts it. Admin
 * diagnostics only; this text never reaches public users. */
function messageOf(payload: unknown): string | null {
  const record = recordOf(payload);
  if (!record) return null;
  const direct =
    stringOf(record.message) ?? stringOf(record.error) ?? stringOf(record.msg);
  if (direct) return direct;
  const data = recordOf(record.data);
  return data ? stringOf(data.message) ?? stringOf(data.error) : null;
}

/** Parse a response body as JSON whatever the HTTP status was.
 * The documented API answers JSON on success and on business
 * failures alike (HTTP 400 with success:false), so the status
 * must never decide whether the body is read. A double-encoded
 * JSON string is unwrapped once; anything unparseable is null. */
export function parsePaymentVerifyPayload(bodyText: string): unknown {
  const text = bodyText.replace(/^\uFEFF/, "").trim();
  if (!text) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed === "string") {
      try {
        return JSON.parse(parsed) as unknown;
      } catch {
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

const ALREADY_REDEEMED = [
  "already been redeemed",
  "already redeemed",
  "already been used",
  "already used",
  "already been claimed",
  "already claimed",
];

const WRONG_SERVICE = [
  "not valid for this service",
  "not for this service",
  "purchased for another",
  "purchased for a different",
  "another service",
  "different service",
  "wrong service",
  "valid for another",
  "use it where you purchased",
  "where you purchased it",
];

/** Wording that points at our credentials or setup, not at the
 * donor's transaction. Only this kind of evidence (or a 401)
 * turns a structured failure into "unavailable". */
const AUTH_OR_CONFIG = [
  "unauthorized",
  "unauthenticated",
  "invalid api key",
  "inactive api key",
  "api key is invalid",
  "api key expired",
  "api key required",
  "api key missing",
  "invalid token",
  "token expired",
  "authentication failed",
  "authentication required",
  "invalid credentials",
  "access denied",
  "permission denied",
  "forbidden",
];

/** Wording that points at a wrong endpoint rather than a wrong
 * transaction, e.g. a duplicated path hitting a framework 404. */
const ENDPOINT_PROBLEM = [
  "route not found",
  "endpoint not found",
  "cannot post",
  "cannot get",
  "method not allowed",
  "page not found",
  "no route",
  "unknown endpoint",
];

const BUSINESS_SUBJECT = [
  "transaction",
  "payment",
  "coupon",
  "trxid",
  "txn",
  "amount",
  "record",
];

/** Pure response mapping, exported for mock tests.
 *
 * The body decides, not the status alone: the API returns
 * HTTP 400 with a structured success:false body for business
 * failures, so already-redeemed and wrong-service keep their
 * specific reasons at 400, and any other structured
 * success:false is an invalid / no-record answer. Only true
 * transport problems map to "unavailable": network or timeout
 * (handled by the caller), a 5xx, an unparseable or non-API
 * body, a 401, or wording that shows an auth, config or
 * endpoint problem. rawMessage and httpStatus always ride
 * along for the admin settings test. */
export function mapPaymentVerifyResponse(
  httpStatus: number,
  payload: unknown,
): PaymentVerifyResult {
  const record = recordOf(payload);
  const rawMessage = messageOf(payload);
  const text = (rawMessage ?? "").toLowerCase();
  const successTrue =
    record !== null &&
    (record.success === true || record.success === "true");
  const successFalse =
    record !== null &&
    (record.success === false || record.success === "false");
  const fail = (reason: PaymentVerifyReason): PaymentVerifyResult => ({
    ok: false,
    reason,
    rawMessage,
    httpStatus,
  });

  if (successTrue && httpStatus >= 200 && httpStatus < 300) {
    return { ok: true, reason: "verified", rawMessage, httpStatus };
  }
  if (ALREADY_REDEEMED.some((phrase) => text.includes(phrase))) {
    return fail("already_redeemed");
  }
  if (WRONG_SERVICE.some((phrase) => text.includes(phrase))) {
    return fail("wrong_service");
  }
  // A success flag on an error status is an inconsistent
  // answer, never a verification.
  if (successTrue) return fail("unavailable");
  if (httpStatus >= 500) return fail("unavailable");
  if (httpStatus === 401 || httpStatus === 405) return fail("unavailable");
  if (AUTH_OR_CONFIG.some((phrase) => text.includes(phrase))) {
    return fail("unavailable");
  }
  if (
    ENDPOINT_PROBLEM.some((phrase) => text.includes(phrase)) ||
    (text.includes("route") && text.includes("could not be found"))
  ) {
    return fail("unavailable");
  }
  // Structured API failure: the service understood the request
  // and rejected the transaction itself, whatever 4xx it used.
  if (successFalse) return fail("invalid");
  // A message-only JSON body on a validation status, or one
  // that is clearly about the transaction, is the same kind of
  // business answer. Anything else is not recognisably the API.
  if (
    record !== null &&
    rawMessage !== null &&
    (httpStatus === 400 ||
      httpStatus === 422 ||
      BUSINESS_SUBJECT.some((word) => text.includes(word)))
  ) {
    return fail("invalid");
  }
  return fail("unavailable");
}

/** Network, timeout or any other failure to get an answer at
 * all. Pure, exported for mock tests. */
export function paymentVerifyTransportFailure(
  rawMessage: string,
): PaymentVerifyResult {
  return { ok: false, reason: "unavailable", rawMessage, httpStatus: null };
}

/** The one save decision: a donation record is written only
 * for a verified result. Every other reason saves nothing. */
export function shouldSaveVerifiedDonation(
  result: PaymentVerifyResult,
): boolean {
  return result.ok && result.reason === "verified";
}

/** Pure request-body builder, exported for mock tests.
 * pkg is always sent: the configured project name, or "HatBadal".
 * note carries the donor identity first when the donor agreed to
 * share their name, then the admin settings note after a separator;
 * anonymous donations send only the settings note, or no note. */
export function buildPaymentVerifyBody(
  input: { txnId: string; amount: number; donorNote?: string | null },
  config: { pkg: string; note: string },
): Record<string, string | number> {
  const body: Record<string, string | number> = {
    txnId: input.txnId,
    amount: input.amount,
    pkg: config.pkg.trim() || "HatBadal",
  };
  const noteParts = [input.donorNote?.trim(), config.note.trim()].filter(
    Boolean,
  );
  if (noteParts.length > 0) body.note = noteParts.join(" | ");
  return body;
}

/** Pure request-header builder, exported for mock tests. The
 * Authorization header is sent only when a usable key is
 * configured, and a key pasted with its own "Bearer " prefix is
 * never doubled. */
export function buildPaymentVerifyHeaders(
  bearerKey: string,
): Record<string, string> {
  const authorization = authorizationHeaderValue(bearerKey);
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(authorization ? { Authorization: authorization } : {}),
  };
}

export async function verifyPayment(input: {
  txnId: string;
  amount: number;
  donorNote?: string | null;
}): Promise<PaymentVerifyResult> {
  const config = await getPaymentVerifyConfig();
  const url = joinIntegrationUrl(config.baseUrl, config.path);
  if (!url) {
    return paymentVerifyTransportFailure(
      "Payment verification is not configured.",
    );
  }

  const body = buildPaymentVerifyBody(input, config);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: buildPaymentVerifyHeaders(config.bearerKey),
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    // Read the body whatever the status: business failures
    // arrive as HTTP 400 with a structured JSON answer.
    const bodyText = await response.text().catch(() => "");
    return mapPaymentVerifyResponse(
      response.status,
      parsePaymentVerifyPayload(bodyText),
    );
  } catch {
    return paymentVerifyTransportFailure(
      "Payment verification service could not be reached.",
    );
  }
}
