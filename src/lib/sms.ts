// HatBadal — Relay-compatible SMS gateway, server-side only.
//
// Built for the relay.sabbirmms.com gateway shape. The Super Admin
// configures the base URL, single and bulk endpoint paths and the
// bearer key in Site Settings (TECHNICAL). Nothing is prefilled.
// Raw gateway messages are kept in these typed results for admin
// diagnostics only; public callers must show friendly messages.

import {
  authorizationHeaderValue,
  joinIntegrationUrl,
  normalizeBearerKey,
} from "@/lib/integration-url";
import { getSecretSetting, getSetting } from "@/lib/site-settings";

export type SmsReason = "sent" | "not_configured" | "rejected" | "unavailable";

export interface SmsConfig {
  baseUrl: string;
  sendPath: string;
  bulkPath: string;
  bearerKey: string;
  configured: boolean;
  bulkConfigured: boolean;
}

export interface SendSmsResult {
  ok: boolean;
  reason: SmsReason;
  messageId: string | null;
  status: string | null;
  /** Admin diagnostics only. Never show this to public users. */
  rawMessage: string | null;
  httpStatus: number | null;
}

export interface BulkSmsMessageResult {
  id: string | null;
  recipient: string;
  status: string | null;
}

export interface SendBulkSmsResult {
  ok: boolean;
  reason: SmsReason;
  totalRecipients: number;
  successCount: number;
  failedCount: number;
  messages: BulkSmsMessageResult[];
  /** Admin diagnostics only. Never show this to public users. */
  rawMessage: string | null;
  httpStatus: number | null;
}

export async function getSmsConfig(): Promise<SmsConfig> {
  const [baseUrl, sendPath, bulkPath, bearerKey] = await Promise.all([
    getSetting<string>("TECHNICAL", "sms_base_url", ""),
    getSetting<string>("TECHNICAL", "sms_send_path", ""),
    getSetting<string>("TECHNICAL", "sms_bulk_path", ""),
    getSecretSetting("TECHNICAL", "sms_bearer_key", ""),
  ]);
  const cleanBaseUrl = String(baseUrl ?? "").trim();
  const cleanSendPath = String(sendPath ?? "").trim();
  const cleanBulkPath = String(bulkPath ?? "").trim();
  const cleanBearerKey = normalizeBearerKey(bearerKey);
  return {
    baseUrl: cleanBaseUrl,
    sendPath: cleanSendPath,
    bulkPath: cleanBulkPath,
    bearerKey: cleanBearerKey,
    configured:
      cleanBearerKey !== "" &&
      joinIntegrationUrl(cleanBaseUrl, cleanSendPath) !== null,
    bulkConfigured:
      cleanBearerKey !== "" &&
      joinIntegrationUrl(cleanBaseUrl, cleanBulkPath) !== null,
  };
}

export async function isSmsConfigured(): Promise<boolean> {
  return (await getSmsConfig()).configured;
}

function recordOf(payload: unknown): Record<string, unknown> | null {
  return payload !== null && typeof payload === "object"
    ? (payload as Record<string, unknown>)
    : null;
}

function stringOf(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function numberOf(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function failureReason(httpStatus: number, rawMessage: string | null): SmsReason {
  const text = (rawMessage ?? "").toLowerCase();
  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    httpStatus === 404 ||
    httpStatus >= 500 ||
    text.includes("unauthorized") ||
    text.includes("invalid api key") ||
    text.includes("inactive api key")
  ) {
    return "unavailable";
  }
  return "rejected";
}

/** Pure single-SMS response mapping, exported for mock tests. */
export function mapSendSmsResponse(
  httpStatus: number,
  payload: unknown,
): SendSmsResult {
  const data = recordOf(payload);
  const rawMessage = stringOf(data?.message);
  if (!data) {
    return {
      ok: false,
      reason: "unavailable",
      messageId: null,
      status: null,
      rawMessage,
      httpStatus,
    };
  }
  const ok = data.success === true && httpStatus >= 200 && httpStatus < 300;
  return {
    ok,
    reason: ok ? "sent" : failureReason(httpStatus, rawMessage),
    messageId: stringOf(data.messageId),
    status: stringOf(data.status),
    rawMessage,
    httpStatus,
  };
}

/** Pure bulk-SMS response mapping, exported for mock tests. */
export function mapSendBulkSmsResponse(
  httpStatus: number,
  payload: unknown,
  recipientCount: number,
): SendBulkSmsResult {
  const data = recordOf(payload);
  const rawMessage = stringOf(data?.message);
  if (!data) {
    return {
      ok: false,
      reason: "unavailable",
      totalRecipients: recipientCount,
      successCount: 0,
      failedCount: recipientCount,
      messages: [],
      rawMessage,
      httpStatus,
    };
  }
  const messages = Array.isArray(data.messages)
    ? data.messages.flatMap((item) => {
        const row = recordOf(item);
        const recipient = stringOf(row?.recipient);
        return row && recipient
          ? [
              {
                id: stringOf(row.id),
                recipient,
                status: stringOf(row.status),
              },
            ]
          : [];
      })
    : [];
  const ok = data.success === true && httpStatus >= 200 && httpStatus < 300;
  const successCount = numberOf(data.successCount, ok ? messages.length : 0);
  const totalRecipients = numberOf(data.totalRecipients, recipientCount);
  return {
    ok,
    reason: ok ? "sent" : failureReason(httpStatus, rawMessage),
    totalRecipients,
    successCount,
    failedCount: numberOf(
      data.failedCount,
      Math.max(0, totalRecipients - successCount),
    ),
    messages,
    rawMessage,
    httpStatus,
  };
}

async function postSms(
  url: string,
  bearerKey: string,
  body: Record<string, unknown>,
): Promise<{ status: number; payload: unknown }> {
  const authorization = authorizationHeaderValue(bearerKey);
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      // postSms only runs when configured, so a key exists; a
      // pasted "Bearer " prefix is never doubled.
      ...(authorization ? { Authorization: authorization } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  return {
    status: response.status,
    payload: await response.json().catch(() => null),
  };
}

export async function sendSms(
  to: string,
  message: string,
): Promise<SendSmsResult> {
  const config = await getSmsConfig();
  const url = joinIntegrationUrl(config.baseUrl, config.sendPath);
  if (!config.configured || !url) {
    return {
      ok: false,
      reason: "not_configured",
      messageId: null,
      status: null,
      rawMessage: "SMS gateway is not configured.",
      httpStatus: null,
    };
  }
  try {
    const { status, payload } = await postSms(url, config.bearerKey, {
      to: to.trim(),
      message,
    });
    return mapSendSmsResponse(status, payload);
  } catch {
    return {
      ok: false,
      reason: "unavailable",
      messageId: null,
      status: null,
      rawMessage: "SMS gateway could not be reached.",
      httpStatus: null,
    };
  }
}

/**
 * Bulk SMS, ready for a future promotional campaign. There is no
 * campaign UI yet; future server-side callers use this function.
 */
export async function sendBulkSms(
  recipients: string[],
  message: string,
): Promise<SendBulkSmsResult> {
  const cleanRecipients = [
    ...new Set(recipients.map((recipient) => recipient.trim()).filter(Boolean)),
  ];
  const config = await getSmsConfig();
  const url = joinIntegrationUrl(config.baseUrl, config.bulkPath);
  if (!config.bulkConfigured || !url) {
    return {
      ok: false,
      reason: "not_configured",
      totalRecipients: cleanRecipients.length,
      successCount: 0,
      failedCount: cleanRecipients.length,
      messages: [],
      rawMessage: "Bulk SMS gateway is not configured.",
      httpStatus: null,
    };
  }
  try {
    const { status, payload } = await postSms(url, config.bearerKey, {
      message,
      recipients: cleanRecipients,
    });
    return mapSendBulkSmsResponse(status, payload, cleanRecipients.length);
  } catch {
    return {
      ok: false,
      reason: "unavailable",
      totalRecipients: cleanRecipients.length,
      successCount: 0,
      failedCount: cleanRecipients.length,
      messages: [],
      rawMessage: "SMS gateway could not be reached.",
      httpStatus: null,
    };
  }
}
