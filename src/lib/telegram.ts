// HatBodol — Telegram bot (Phase 6).
// The bot does NOT exist yet: the user creates it with @BotFather and
// pastes the token + chat/channel IDs into Site Settings > Technical
// (see docs/telegram.md). Everything here reads those settings.
// With no token configured the helpers never break the listing flow:
// calls return a typed failure instead of throwing. Failures are also
// written to the audit log so the admin settings page can show the
// last Telegram error instead of failing silently.

import db from "@/lib/db";
import { getSecretSetting, getSetting, toBool } from "@/lib/site-settings";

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
): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        actorId: null,
        action: ok ? "telegram.success" : "telegram.failure",
        entityType: "Telegram",
        entityId: operation,
        details: { operation, message: message.slice(0, 500) },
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
 *  localhost View buttons are omitted because Telegram can reject
 *  the whole message for an invalid inline URL. */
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

interface TelegramApiResult {
  ok: boolean;
  result?: {
    message_id?: number;
    url?: string;
    pending_update_count?: number;
    last_error_message?: string;
  };
  description?: string;
  error_code?: number;
}

/** Public site URL for "দেখুন" links. A `site_url` TECHNICAL
 *  setting wins when someone adds one; otherwise NEXTAUTH_URL.
 *  Returns "" when neither is set, so callers omit the button
 *  instead of building a broken link. */
export async function getSiteUrl(): Promise<string> {
  try {
    const fromSetting = await getSetting<string>(
      "TECHNICAL",
      "site_url",
      "",
    );
    if (fromSetting.trim()) return fromSetting.trim().replace(/\/+$/, "");
  } catch {
    // Fall through to the env value below.
  }
  return (process.env.NEXTAUTH_URL ?? "").trim().replace(/\/+$/, "");
}

/** Default webhook URL: site URL + the webhook path, or "" when
 *  no site URL is known. */
export async function getDefaultWebhookUrl(): Promise<string> {
  const siteUrl = await getSiteUrl();
  return siteUrl ? `${siteUrl}/api/telegram/webhook` : "";
}

/** One "দেখুন" URL button, as its own keyboard row. */
function viewButtonRow(url: string): Record<string, unknown>[] {
  return [{ text: "দেখুন", url }];
}

async function telegramCall(
  token: string,
  method: string,
  body: Record<string, unknown>,
): Promise<TelegramApiResult> {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => null)) as TelegramApiResult | null;
  if (!data) return { ok: false, description: "Empty response from Telegram" };
  return data;
}

export interface ReviewListing {
  id: string;
  title: string;
  price: number;
  areaName: string;
}

export interface TelegramSendResult {
  ok: boolean;
  messageId: number | null;
  description: string;
}

export async function sendTelegramMessageDetailed(
  chatId: string,
  text: string,
  replyMarkup?: Record<string, unknown>,
): Promise<TelegramSendResult> {
  const cfg = await getTelegramConfig();
  if (cfg.configError) {
    return { ok: false, messageId: null, description: cfg.configError };
  }
  if (!cfg.token || !chatId) {
    return {
      ok: false,
      messageId: null,
      description: "Telegram bot token or chat/channel ID is not configured.",
    };
  }
  try {
    const data = await telegramCall(cfg.token, "sendMessage", {
      chat_id: chatId,
      text,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
    return {
      ok: data.ok,
      messageId: data.ok ? (data.result?.message_id ?? null) : null,
      description:
        data.description ??
        (data.ok ? "Message sent." : "Telegram rejected the message."),
    };
  } catch (error) {
    return {
      ok: false,
      messageId: null,
      description:
        error instanceof Error
          ? `Could not reach Telegram: ${error.message}`
          : "Could not reach Telegram.",
    };
  }
}

/** Send a message with Approve / Decline buttons. Returns the
 *  Telegram message id, or null when nothing was sent. */
export async function sendTelegramMessage(
  chatId: string,
  text: string,
  replyMarkup?: Record<string, unknown>,
): Promise<number | null> {
  return (await sendTelegramMessageDetailed(chatId, text, replyMarkup)).messageId;
}

/** Send a photo with a caption. Returns the Telegram message id,
 *  or null when nothing was sent. */
export async function sendTelegramPhotoDetailed(
  chatId: string,
  photoUrl: string,
  caption: string,
  replyMarkup?: Record<string, unknown>,
): Promise<TelegramSendResult> {
  const cfg = await getTelegramConfig();
  if (cfg.configError) {
    return { ok: false, messageId: null, description: cfg.configError };
  }
  if (!cfg.token || !chatId) {
    return {
      ok: false,
      messageId: null,
      description: "Telegram bot token or chat/channel ID is not configured.",
    };
  }
  try {
    const data = await telegramCall(cfg.token, "sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      caption,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
    return {
      ok: data.ok,
      messageId: data.ok ? (data.result?.message_id ?? null) : null,
      description:
        data.description ??
        (data.ok ? "Photo sent." : "Telegram rejected the photo."),
    };
  } catch (error) {
    return {
      ok: false,
      messageId: null,
      description:
        error instanceof Error
          ? `Could not reach Telegram: ${error.message}`
          : "Could not reach Telegram.",
    };
  }
}

export async function sendTelegramPhoto(
  chatId: string,
  photoUrl: string,
  caption: string,
  replyMarkup?: Record<string, unknown>,
): Promise<number | null> {
  return (await sendTelegramPhotoDetailed(chatId, photoUrl, caption, replyMarkup))
    .messageId;
}

/** Edit a message sent earlier (used after Approve / Decline).
 *  The empty inline keyboard removes the buttons. */
export async function editTelegramMessage(
  chatId: string,
  messageId: number,
  text: string,
): Promise<boolean> {
  const cfg = await getTelegramConfig();
  if (!cfg.token || !chatId) return false;
  try {
    const data = await telegramCall(cfg.token, "editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text,
      reply_markup: { inline_keyboard: [] },
    });
    return data.ok;
  } catch {
    return false;
  }
}

/** Dismiss the loading spinner on a tapped inline button. */
export async function answerTelegramCallback(
  callbackQueryId: string,
  text?: string,
): Promise<void> {
  const cfg = await getTelegramConfig();
  if (!cfg.token || !callbackQueryId) return;
  try {
    await telegramCall(cfg.token, "answerCallbackQuery", {
      callback_query_id: callbackQueryId,
      ...(text ? { text } : {}),
    });
  } catch {
    // Never fail the webhook because the answer failed.
  }
}

/** Notify the channel/group that a listing is waiting for review,
 *  with Approve / Decline buttons. Fire-and-forget: returns false
 *  (never throws) when Telegram is unconfigured or unreachable,
 *  and when the listing is already live. */
export async function notifyListingForReview(
  listing: ReviewListing,
): Promise<boolean> {
  try {
    const cfg = await getTelegramConfig();
    const target = telegramTargetChat(cfg);
    if (cfg.configError || !cfg.token || !target) {
      await recordTelegramEvent(
        false,
        "review_notification",
        cfg.configError || "Telegram bot token or review chat ID is not configured.",
      );
      return false;
    }
    const text = [
      "নতুন বিজ্ঞাপন — অনুমোদনের অপেক্ষায়",
      "",
      `শিরোনাম: ${listing.title}`,
      `দাম: ৳${bnDigits(listing.price)}`,
      `এলাকা: ${listing.areaName}`,
    ].join("\n");
    const siteUrl = await getSiteUrl();
    const rows: Record<string, unknown>[][] = [
      [
        {
          text: "অনুমোদন করুন",
          callback_data: `approve:${listing.id}`,
        },
        {
          text: "প্রত্যাখ্যান করুন",
          callback_data: `decline:${listing.id}`,
        },
      ],
    ];
    // Second row: "দেখুন" links straight to the listing detail
    // page. Omitted when no site URL is known, never a broken link.
    if (siteUrl && isPublicHttpsUrl(siteUrl)) {
      rows.push(viewButtonRow(`${siteUrl}/listing/${listing.id}`));
    }
    const result = await sendTelegramMessageDetailed(target, text, {
      inline_keyboard: rows,
    });
    await recordTelegramEvent(
      result.ok,
      "review_notification",
      result.description,
    );
    return result.ok;
  } catch (error) {
    await recordTelegramEvent(
      false,
      "review_notification",
      error instanceof Error ? error.message : "Unknown Telegram error.",
    );
    return false;
  }
}

/** Send a TEST message with the same Approve / Decline buttons as a
 *  real pending-post notification, clearly labelled as a test, so
 *  the admin can verify the bot, the formatting and the buttons end
 *  to end. The buttons carry listing id "test"; the webhook answers
 *  them without touching any listing. Returns the message id, or
 *  null when Telegram is unconfigured or unreachable. */
export async function sendTelegramTest(): Promise<TelegramSendResult> {
  try {
    const cfg = await getTelegramConfig();
    const target = telegramTargetChat(cfg);
    if (cfg.configError || !cfg.token || !target) {
      const description =
        cfg.configError ||
        "Telegram bot token or review chat/channel ID is not configured.";
      await recordTelegramEvent(false, "test_message", description);
      return { ok: false, messageId: null, description };
    }
    const text = [
      "টেস্ট মেসেজ — হাতবদল Telegram বট",
      "",
      "এটা একটি পরীক্ষামূলক মেসেজ। নিচের বাটন দুটো আসল বিজ্ঞাপন",
      "অনুমোদনের বাটনের মতোই কাজ করে কিনা যাচাই করুন। কোনো",
      "বিজ্ঞাপন বদলাবে না।",
      "",
      "শিরোনাম: (টেস্ট) উদাহরণ বই",
      "দাম: ৳০",
      "এলাকা: ময়মনসিংহ",
    ].join("\n");
    const siteUrl = await getSiteUrl();
    const rows: Record<string, unknown>[][] = [
      [
        {
          text: "অনুমোদন করুন",
          callback_data: "approve:test",
        },
        {
          text: "প্রত্যাখ্যান করুন",
          callback_data: "decline:test",
        },
      ],
    ];
    // A test has no listing, so "দেখুন" links to the site home.
    // Omit it on localhost: Telegram can reject the whole message
    // for a non-public inline URL.
    if (siteUrl && isPublicHttpsUrl(siteUrl)) {
      rows.push(viewButtonRow(siteUrl));
    }
    const result = await sendTelegramMessageDetailed(target, text, {
      inline_keyboard: rows,
    });
    await recordTelegramEvent(result.ok, "test_message", result.description);
    return result;
  } catch (error) {
    const description =
      error instanceof Error ? error.message : "Unknown Telegram error.";
    await recordTelegramEvent(false, "test_message", description);
    return { ok: false, messageId: null, description };
  }
}

/** The test message, rewritten after a button tap, so the channel
 *  shows the button round-trip worked. No listing is ever touched. */
export function testDecisionText(approved: boolean): string {
  return [
    "টেস্ট মেসেজ — বাটন যাচাই সম্পন্ন",
    "",
    approved
      ? "চাপা হয়েছে: অনুমোদন করুন"
      : "চাপা হয়েছে: প্রত্যাখ্যান করুন",
    "কোনো বিজ্ঞাপন বদলায়নি।",
  ].join("\n");
}

/** The review message, rewritten after a decision, so the channel
 *  shows what happened to the listing. */
export function reviewDecisionText(
  listing: ReviewListing,
  approved: boolean,
): string {
  return [
    approved
      ? "বিজ্ঞাপন অনুমোদিত হয়েছে"
      : "বিজ্ঞাপন প্রত্যাখ্যান করা হয়েছে",
    "",
    `শিরোনাম: ${listing.title}`,
    `দাম: ৳${bnDigits(listing.price)}`,
    `এলাকা: ${listing.areaName}`,
  ].join("\n");
}

/** Post an approved (ACTIVE) listing to the configured Telegram
 *  channel. PUBLIC info only: photo, title, description, price
 *  and a "দেখুন" button. No seller name, phone or address, ever.
 *  Returns false silently (never throws) when the channel toggle
 *  is OFF, no channel ID or token is set, the listing is not
 *  ACTIVE, or Telegram is unreachable — approval must never break
 *  because of this. A photo is used only when its URL is absolute
 *  (Telegram cannot fetch a relative URL); otherwise the post is
 *  a text message with the same button. */
export async function postListingToChannel(
  listingId: string,
): Promise<boolean> {
  try {
    const cfg = await getTelegramConfig();
    if (!cfg.token || !cfg.channelId) return false;
    const enabled = toBool(
      await getSetting<unknown>(
        "TECHNICAL",
        "telegram_channel_enabled",
        false,
      ),
    );
    if (!enabled) return false;
    const listing = (await db.listing.findUnique({
      where: { id: listingId },
      select: {
        id: true,
        title: true,
        description: true,
        price: true,
        status: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true },
        },
      },
    })) as
      | {
          id: string;
          title: string;
          description: string;
          price: number;
          status: string;
          images: { url: string }[];
        }
      | null;
    if (!listing || listing.status !== "ACTIVE") return false;
    const desc = listing.description.trim();
    const shortDesc =
      desc.length > 300 ? `${desc.slice(0, 300)}…` : desc;
    const priceLine =
      listing.price > 0
        ? `দাম: ৳${bnDigits(listing.price)}`
        : "দাম: ফ্রি";
    const captionLines = [
      "নতুন বিজ্ঞাপন — হাতবদল",
      "",
      listing.title,
    ];
    if (shortDesc) captionLines.push(shortDesc);
    captionLines.push(priceLine);
    const caption = captionLines.join("\n");
    const siteUrl = await getSiteUrl();
    const replyMarkup =
      !isPublicHttpsUrl(siteUrl)
        ? undefined
        : {
            inline_keyboard: [viewButtonRow(`${siteUrl}/listing/${listing.id}`)],
          };
    const photoUrl = listing.images[0]?.url ?? "";
    const absolutePhoto = isPublicHttpsUrl(photoUrl) ? photoUrl : "";
    let result = absolutePhoto
      ? await sendTelegramPhotoDetailed(
          cfg.channelId,
          absolutePhoto,
          caption,
          replyMarkup,
        )
      : await sendTelegramMessageDetailed(cfg.channelId, caption, replyMarkup);
    // A bad or unreachable photo must not lose the channel post.
    if (!result.ok && absolutePhoto) {
      const photoError = result.description;
      result = await sendTelegramMessageDetailed(
        cfg.channelId,
        caption,
        replyMarkup,
      );
      if (result.ok) {
        result = {
          ...result,
          description: `Photo failed (${photoError}); text post sent.`,
        };
      }
    }
    await recordTelegramEvent(result.ok, "channel_post", result.description);
    return result.ok;
  } catch (error) {
    await recordTelegramEvent(
      false,
      "channel_post",
      error instanceof Error ? error.message : "Unknown Telegram error.",
    );
    return false;
  }
}

export interface TelegramWebhookInfo {
  url: string | null;
  pending_update_count: number | null;
  last_error_message: string | null;
}

/** Current webhook state from Telegram's getWebhookInfo. Nulls
 *  when the bot is unconfigured or Telegram cannot be reached. */
export async function getTelegramWebhookInfo(): Promise<
  TelegramWebhookInfo & { ok: boolean; description?: string }
> {
  const empty: TelegramWebhookInfo = {
    url: null,
    pending_update_count: null,
    last_error_message: null,
  };
  try {
    const cfg = await getTelegramConfig();
    if (cfg.configError) {
      return { ...empty, ok: false, description: cfg.configError };
    }
    if (!cfg.token) {
      return {
        ...empty,
        ok: false,
        description: "Telegram bot token is not configured.",
      };
    }
    const data = await telegramCall(cfg.token, "getWebhookInfo", {});
    if (!data.ok || !data.result) {
      return {
        ...empty,
        ok: false,
        description: data.description ?? undefined,
      };
    }
    return {
      url: data.result.url ?? null,
      pending_update_count: data.result.pending_update_count ?? null,
      last_error_message: data.result.last_error_message ?? null,
      ok: true,
    };
  } catch (error) {
    return {
      ...empty,
      ok: false,
      description:
        error instanceof Error
          ? `Could not reach Telegram: ${error.message}`
          : "Could not reach Telegram.",
    };
  }
}

/** Register the webhook URL with Telegram, sending the stored
 *  webhook secret as secret_token when one is set. Returns
 *  Telegram's ok flag and description; never throws. */
export async function setTelegramWebhook(
  url: string,
): Promise<{ ok: boolean; description?: string }> {
  try {
    const cfg = await getTelegramConfig();
    if (cfg.configError) return { ok: false, description: cfg.configError };
    if (!cfg.token) {
      return { ok: false, description: "Telegram বট টোকেন সেট করা নেই।" };
    }
    if (!isPublicHttpsUrl(url)) {
      return {
        ok: false,
        description:
          "Webhook URL must be a public HTTPS URL. Telegram cannot reach localhost or a private network address.",
      };
    }
    const data = await telegramCall(cfg.token, "setWebhook", {
      url,
      ...(cfg.webhookSecret
        ? { secret_token: cfg.webhookSecret }
        : {}),
    });
    await recordTelegramEvent(
      data.ok,
      "set_webhook",
      data.description ?? (data.ok ? "Webhook set." : "Telegram rejected the webhook."),
    );
    return { ok: data.ok, description: data.description };
  } catch (error) {
    const description =
      error instanceof Error
        ? `Telegram-এ সংযোগ করা যায়নি: ${error.message}`
        : "Telegram-এ সংযোগ করা যায়নি।";
    await recordTelegramEvent(false, "set_webhook", description);
    return { ok: false, description };
  }
}
