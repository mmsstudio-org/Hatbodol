// HatBadal — Telegram webhook info and registration.
// Split out of src/lib/telegram.ts; behaviour unchanged.

import {
  getTelegramConfig,
  isPublicHttpsUrl,
  recordTelegramEvent,
} from "./config";
import { telegramCall } from "./api";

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
