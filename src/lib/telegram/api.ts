// HatBodol — Telegram Bot API calls (send/edit/answer).
// Split out of src/lib/telegram.ts; behaviour unchanged.

import { getTelegramConfig } from "./config";
import { truncateTelegramText } from "./messages";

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

export async function telegramCall(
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

export interface TelegramEditResult {
  ok: boolean;
  description: string;
}

/** Edit a message sent earlier (used after Accept / Deny). Photo
 *  messages need editMessageCaption; text messages need
 *  editMessageText. When the caller does not know which kind the
 *  original message was, try text first and then caption so older
 *  review messages still update. The empty inline keyboard removes
 *  the decision buttons. */
export async function editTelegramMessageDetailed(
  chatId: string,
  messageId: number,
  text: string,
  options: { isPhoto?: boolean } = {},
): Promise<TelegramEditResult> {
  const cfg = await getTelegramConfig();
  if (cfg.configError) return { ok: false, description: cfg.configError };
  if (!cfg.token || !chatId) {
    return {
      ok: false,
      description: "Telegram bot token or chat/channel ID is not configured.",
    };
  }
  const attempts =
    options.isPhoto === true
      ? ["editMessageCaption"]
      : options.isPhoto === false
        ? ["editMessageText"]
        : ["editMessageText", "editMessageCaption"];
  let lastDescription = "Telegram rejected the message edit.";
  for (const method of attempts) {
    try {
      const data = await telegramCall(cfg.token, method, {
        chat_id: chatId,
        message_id: messageId,
        ...(method === "editMessageCaption"
          ? { caption: truncateTelegramText(text, 1024) }
          : { text: truncateTelegramText(text, 4096) }),
        reply_markup: { inline_keyboard: [] },
      });
      if (data.ok) {
        return {
          ok: true,
          description: data.description ?? "Telegram message updated.",
        };
      }
      lastDescription = data.description ?? lastDescription;
    } catch (error) {
      lastDescription =
        error instanceof Error
          ? `Could not reach Telegram: ${error.message}`
          : "Could not reach Telegram.";
    }
  }
  return { ok: false, description: lastDescription };
}

export async function editTelegramMessage(
  chatId: string,
  messageId: number,
  text: string,
  options: { isPhoto?: boolean } = {},
): Promise<boolean> {
  return (await editTelegramMessageDetailed(chatId, messageId, text, options))
    .ok;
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
