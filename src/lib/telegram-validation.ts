// HatBodol — Telegram setting validation (shared, pure).
// Used by the admin settings form for inline errors and by the save
// route as a server-side backstop. Returns the message in both
// languages as a pair, so the UI shows ONE language following
// the site language, never BN and EN stacked together. Empty is
// always allowed: it clears / keeps the stored value.

export type TelegramCheck = { bn: string; en: string } | null;

function bad(bn: string, en: string): TelegramCheck {
  return { bn, en };
}

export function validateTelegramSetting(
  key: string,
  raw: unknown,
): TelegramCheck {
  if (raw === null || raw === undefined) return null;
  const value = String(raw).trim();
  if (value === "") return null;
  switch (key) {
    case "telegram_bot_token":
      // <digits>:<A-Za-z0-9_->
      if (!/^\d{5,}:[A-Za-z0-9_-]{20,}$/.test(value)) {
        return bad(
          "বট টোকেন দেখতে 123456:AA... এর মতো হবে (@BotFather থেকে)",
          "Bot token must look like 123456:AA… (from @BotFather)",
        );
      }
      return null;
    case "telegram_chat_id":
      // private review chat: numeric (often -100…), or @username for a public group
      if (!/^(-?\d{5,}|@[A-Za-z0-9_]{5,})$/.test(value)) {
        return bad(
          "চ্যাট আইডি সংখ্যা (যেমন -1001234567890) বা @username হতে হবে",
          "Chat ID must be a number (e.g. -1001234567890) or @username",
        );
      }
      return null;
    case "telegram_channel_id":
      if (!/^(-?\d{5,}|@[A-Za-z0-9_]{5,})$/.test(value)) {
        return bad(
          "চ্যানেল আইডি সংখ্যা (যেমন -1001234567890) বা @username হতে হবে",
          "Channel ID must be a number (e.g. -1001234567890) or @username",
        );
      }
      return null;
    case "telegram_webhook_secret":
      if (!/^[A-Za-z0-9_-]{1,256}$/.test(value)) {
        return bad(
          "সিক্রেটে শুধু A–Z, a–z, 0–9, _ ও - ব্যবহার করুন (সর্বোচ্চ ২৫৬)",
          "Secret may only contain A–Z, a–z, 0–9, _ and - (max 256)",
        );
      }
      return null;
    case "telegram_webhook_url":
      if (!/^https:\/\/.+/i.test(value)) {
        return bad(
          "ওয়েবহুক URL অবশ্যই https:// দিয়ে শুরু হবে",
          "Webhook URL must start with https://",
        );
      }
      if (!/\/api\/telegram\/webhook\/?$/.test(value)) {
        return bad(
          "ওয়েবহুক URL অবশ্যই /api/telegram/webhook দিয়ে শেষ হবে",
          "Webhook URL must end with /api/telegram/webhook",
        );
      }
      return null;
    default:
      return null;
  }
}
