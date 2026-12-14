// HatBodol — Telegram configuration, diagnostics and site-URL
// helpers.
// Split out of src/lib/telegram.ts; behaviour unchanged.

import db from "@/lib/db";
import { getSecretSetting, getSetting } from "@/lib/site-settings";

export interface TelegramConfig {
  token: string;
  chatId: string;
  channelId: string;
  webhookSecret: string;
  configError: string;
}

async function readSecret(key: string): Promise<{ value: string; error: string }> {
  try {
    return {
      value: (await getSecretSetting("TECHNICAL", key)).trim(),
      error: "",
    };
  } catch {
    return {
      value: "",
      error:
        "Telegram secret could not be decrypted. Check ENCRYPTION_KEY, then save the Telegram token and webhook secret again.",
    };
  }
}

export async function getTelegramConfig(): Promise<TelegramConfig> {
  const [token, webhookSecret, chatId, channelId] = await Promise.all([
    readSecret("telegram_bot_token"),
    readSecret("telegram_webhook_secret"),
    getSetting<unknown>("TECHNICAL", "telegram_chat_id", ""),
    getSetting<unknown>("TECHNICAL", "telegram_channel_id", ""),
  ]);
  return {
    token: token.value,
    chatId: String(chatId ?? "").trim(),
    channelId: String(channelId ?? "").trim(),
    webhookSecret: webhookSecret.value,
    configError: token.error || webhookSecret.error,
  };
}

/** Review messages go to the admin chat/group first. The public
 *  channel is only the fallback when no review chat is configured;
 *  channel posting for approved listings uses channelId separately. */
export function telegramTargetChat(cfg: TelegramConfig): string {
  return cfg.chatId || cfg.channelId;
}

export async function recordTelegramEvent(
  ok: boolean,
  operation: string,
  message: string,
  extraDetails: Record<string, unknown> = {},
): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        actorId: null,
        action: ok ? "telegram.success" : "telegram.failure",
        entityType: "Telegram",
        entityId: operation,
        details: {
          operation,
          message: message.slice(0, 500),
          ...extraDetails,
        },
      },
    });
  } catch {
    // Diagnostics must never break the listing or webhook flow.
  }
}

export interface TelegramDiagnostic {
  message: string;
  at: string;
}

export async function getTelegramDiagnostics(): Promise<{
  lastFailure: TelegramDiagnostic | null;
  lastSuccess: TelegramDiagnostic | null;
}> {
  try {
    const rows = (await db.auditLog.findMany({
      where: { action: { in: ["telegram.failure", "telegram.success"] } },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { action: true, details: true, createdAt: true },
    })) as { action: string; details: unknown; createdAt: Date }[];
    const pick = (action: string): TelegramDiagnostic | null => {
      const row = rows.find((r) => r.action === action);
      if (!row) return null;
      const details = row.details as { operation?: unknown; message?: unknown } | null;
      const operation = typeof details?.operation === "string" ? details.operation : "telegram";
      const message = typeof details?.message === "string" ? details.message : "";
      return {
        message: message ? `${operation}: ${message}` : operation,
        at: row.createdAt.toISOString(),
      };
    };
    return {
      lastFailure: pick("telegram.failure"),
      lastSuccess: pick("telegram.success"),
    };
  } catch {
    return { lastFailure: null, lastSuccess: null };
  }
}

/** Telegram can only call public HTTPS URLs. Localhost, private LAN
 *  addresses and .local names are rejected before setWebhook, and
 *  View Product buttons are always attempted (even on localhost,
 *  at the admin's request); if Telegram rejects the button URL the
 *  send retries once without that button, so the review message
 *  itself is never lost over a link. */
export function isPublicHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host === "::1"
    ) {
      return false;
    }
    const parts = host.split(".").map(Number);
    if (parts.length === 4 && parts.every((n) => Number.isInteger(n))) {
      const [a, b] = parts;
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        a >= 224
      ) {
        return false;
      }
    }
    return host.includes(".");
  } catch {
    return false;
  }
}

export function isTelegramConfigured(cfg: TelegramConfig): boolean {
  return Boolean(cfg.token && telegramTargetChat(cfg));
}

/** Latin digits to Bangla digits, for prices in messages. */
export function bnDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
}

/** Normalise a site URL typed by the admin: trim, add https://
 *  when no scheme was given, strip trailing slashes. Returns ""
 *  when it does not parse as an http(s) URL. */
export function normalizeSiteUrl(value: string): string {
  let v = value.trim();
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  try {
    const url = new URL(v);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

/** True when the link base only opens on the same machine
 *  (localhost / private LAN), so Telegram buttons may not open
 *  from a phone. */
export function isLocalSiteUrl(value: string): boolean {
  return Boolean(value) && !isPublicHttpsUrl(value);
}

/** Public site URL for "View Product" and other outside links.
 *  Source order: Site Settings site_public_url (TECHNICAL), then
 *  the older site_url key, then NEXTAUTH_URL. Returns "" when
 *  none is set or none parses, so callers omit the button instead
 *  of building a broken link. A localhost base is returned as-is:
 *  the button is attempted and the send retries without it if
 *  Telegram rejects the URL. */
export async function getSiteUrl(): Promise<string> {
  for (const key of ["site_public_url", "site_url"]) {
    try {
      const fromSetting = await getSetting<string>("TECHNICAL", key, "");
      const normalized = normalizeSiteUrl(fromSetting ?? "");
      if (normalized) return normalized;
    } catch {
      // Fall through to the next source.
    }
  }
  return normalizeSiteUrl(process.env.NEXTAUTH_URL ?? "");
}

/** Default webhook URL: site URL + the webhook path, or "" when
 *  no site URL is known. */
export async function getDefaultWebhookUrl(): Promise<string> {
  const siteUrl = await getSiteUrl();
  return siteUrl ? `${siteUrl}/api/telegram/webhook` : "";
}
