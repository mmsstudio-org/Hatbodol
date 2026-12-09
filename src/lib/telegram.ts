// HatBodol — Telegram bot (Phase 6).
// The bot does NOT exist yet: the user creates it with @BotFather and
// pastes the token + chat/channel IDs into Site Settings > Technical
// (see docs/telegram.md). Everything here reads those settings.
// With no token configured the helpers do nothing silently and never
// break the listing flow: every call is wrapped in try/catch and
// returns false instead of throwing.

import db from "@/lib/db";
import { getSecretSetting, getSetting, toBool } from "@/lib/site-settings";

export interface TelegramConfig {
  token: string;
  chatId: string;
  channelId: string;
  webhookSecret: string;
}

export async function getTelegramConfig(): Promise<TelegramConfig> {
  return {
    token: await getSecretSetting("TECHNICAL", "telegram_bot_token"),
    chatId: await getSetting("TECHNICAL", "telegram_chat_id", ""),
    channelId: await getSetting("TECHNICAL", "telegram_channel_id", ""),
    webhookSecret: await getSecretSetting(
      "TECHNICAL",
      "telegram_webhook_secret",
    ),
  };
}

/** Channel wins; a group/private chat ID is the fallback target. */
export function telegramTargetChat(cfg: TelegramConfig): string {
  return cfg.channelId || cfg.chatId;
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

/** Send a message with Approve / Decline buttons. Returns the
 *  Telegram message id, or null when nothing was sent. */
export async function sendTelegramMessage(
  chatId: string,
  text: string,
  replyMarkup?: Record<string, unknown>,
): Promise<number | null> {
  const cfg = await getTelegramConfig();
  if (!cfg.token || !chatId) return null;
  try {
    const data = await telegramCall(cfg.token, "sendMessage", {
      chat_id: chatId,
      text,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
    if (!data.ok) return null;
    return data.result?.message_id ?? null;
  } catch {
    return null;
  }
}

/** Send a photo with a caption. Returns the Telegram message id,
 *  or null when nothing was sent. */
export async function sendTelegramPhoto(
  chatId: string,
  photoUrl: string,
  caption: string,
  replyMarkup?: Record<string, unknown>,
): Promise<number | null> {
  const cfg = await getTelegramConfig();
  if (!cfg.token || !chatId) return null;
  try {
    const data = await telegramCall(cfg.token, "sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      caption,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
    if (!data.ok) return null;
    return data.result?.message_id ?? null;
  } catch {
    return null;
  }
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
    if (!cfg.token || !target) return false;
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
    if (siteUrl) {
      rows.push(viewButtonRow(`${siteUrl}/listing/${listing.id}`));
    }
    const messageId = await sendTelegramMessage(target, text, {
      inline_keyboard: rows,
    });
    return messageId !== null;
  } catch {
    return false;
  }
}

/** Send a TEST message with the same Approve / Decline buttons as a
 *  real pending-post notification, clearly labelled as a test, so
 *  the admin can verify the bot, the formatting and the buttons end
 *  to end. The buttons carry listing id "test"; the webhook answers
 *  them without touching any listing. Returns the message id, or
 *  null when Telegram is unconfigured or unreachable. */
export async function sendTelegramTest(): Promise<number | null> {
  try {
    const cfg = await getTelegramConfig();
    const target = telegramTargetChat(cfg);
    if (!cfg.token || !target) return null;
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
    if (siteUrl) {
      rows.push(viewButtonRow(siteUrl));
    }
    return await sendTelegramMessage(target, text, {
      inline_keyboard: rows,
    });
  } catch {
    return null;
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
      siteUrl === ""
        ? undefined
        : {
            inline_keyboard: [viewButtonRow(`${siteUrl}/listing/${listing.id}`)],
          };
    const photoUrl = listing.images[0]?.url ?? "";
    const absolutePhoto = /^https?:\/\//i.test(photoUrl) ? photoUrl : "";
    const messageId = absolutePhoto
      ? await sendTelegramPhoto(
          cfg.channelId,
          absolutePhoto,
          caption,
          replyMarkup,
        )
      : await sendTelegramMessage(cfg.channelId, caption, replyMarkup);
    return messageId !== null;
  } catch {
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
    if (!cfg.token) return { ...empty, ok: false };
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
  } catch {
    return { ...empty, ok: false };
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
    if (!cfg.token) {
      return { ok: false, description: "Telegram বট টোকেন সেট করা নেই।" };
    }
    const data = await telegramCall(cfg.token, "setWebhook", {
      url,
      ...(cfg.webhookSecret
        ? { secret_token: cfg.webhookSecret }
        : {}),
    });
    return { ok: data.ok, description: data.description };
  } catch {
    return { ok: false, description: "Telegram-এ সংযোগ করা যায়নি।" };
  }
}
