// HatBodol — MMS payment verification, server-side only.
//
// The Super Admin configures the base URL, endpoint path, optional
// bearer key, optional package/project name and optional note in
// Site Settings. The pkg field always carries the project name:
// the configured value, or "HatBodol" when the admin left it empty.
// (TECHNICAL). Nothing is prefilled and no credential or raw API
// message is ever sent to a public client. Callers map the typed
// reason to a friendly message; rawMessage exists only so the
// admin settings test can show what the service answered.

import { joinIntegrationUrl } from "@/lib/integration-url";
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
    bearerKey: bearerKey.trim(),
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

function messageOf(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const message = (payload as { message?: unknown }).message;
  return typeof message === "string" && message.trim() ? message : null;
}

/** Pure response mapping, exported for mock tests. */
export function mapPaymentVerifyResponse(
  httpStatus: number,
  payload: unknown,
): PaymentVerifyResult {
  const rawMessage = messageOf(payload);
  const success =
    payload !== null &&
    typeof payload === "object" &&
    (payload as { success?: unknown }).success === true;
  if (success && httpStatus >= 200 && httpStatus < 300) {
    return { ok: true, reason: "verified", rawMessage, httpStatus };
  }

  const text = (rawMessage ?? "").toLowerCase();
  if (
    text.includes("already been redeemed") ||
    text.includes("already redeemed") ||
    text.includes("already been used") ||
    text.includes("already used")
  ) {
    return { ok: false, reason: "already_redeemed", rawMessage, httpStatus };
  }
  if (
    text.includes("not valid for this service") ||
    text.includes("purchased for another") ||
    text.includes("another service") ||
    text.includes("wrong service")
  ) {
    return { ok: false, reason: "wrong_service", rawMessage, httpStatus };
  }
  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    httpStatus === 404 ||
    httpStatus >= 500 ||
    text.includes("unauthorized") ||
    text.includes("invalid api key") ||
    text.includes("inactive api key")
  ) {
    return { ok: false, reason: "unavailable", rawMessage, httpStatus };
  }
  if (payload === null || typeof payload !== "object") {
    return { ok: false, reason: "unavailable", rawMessage, httpStatus };
  }
  return { ok: false, reason: "invalid", rawMessage, httpStatus };
}

/** Pure request-body builder, exported for mock tests.
 * pkg is always sent: the configured project name, or "HatBodol".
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
    pkg: config.pkg.trim() || "HatBodol",
  };
  const noteParts = [input.donorNote?.trim(), config.note.trim()].filter(
    Boolean,
  );
  if (noteParts.length > 0) body.note = noteParts.join(" | ");
  return body;
}

export async function verifyPayment(input: {
  txnId: string;
  amount: number;
  donorNote?: string | null;
}): Promise<PaymentVerifyResult> {
  const config = await getPaymentVerifyConfig();
  const url = joinIntegrationUrl(config.baseUrl, config.path);
  if (!url) {
    return {
      ok: false,
      reason: "unavailable",
      rawMessage: "Payment verification is not configured.",
      httpStatus: null,
    };
  }

  const body = buildPaymentVerifyBody(input, config);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(config.bearerKey
          ? { Authorization: `Bearer ${config.bearerKey}` }
          : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const payload: unknown = await response.json().catch(() => null);
    return mapPaymentVerifyResponse(response.status, payload);
  } catch {
    return {
      ok: false,
      reason: "unavailable",
      rawMessage: "Payment verification service could not be reached.",
      httpStatus: null,
    };
  }
}
