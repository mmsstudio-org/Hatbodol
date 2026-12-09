// HatBodol — Telegram bot (Phase 6).
// The bot does NOT exist yet: the user creates it with @BotFather and
// pastes the token + chat/channel IDs into Site Settings > Technical
// (see docs/telegram.md). Everything here reads those settings.
// With no token configured the helpers do nothing silently and never
// break the listing flow: every call is wrapped in try/catch and
// returns false instead of throwing.

import { getSecretSetting, getSetting } from "@/lib/site-settings";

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
  result?: { message_id?: number };
  description?: string;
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
    const messageId = await sendTelegramMessage(target, text, {
      inline_keyboard: [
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
      ],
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
    return await sendTelegramMessage(target, text, {
      inline_keyboard: [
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
      ],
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
