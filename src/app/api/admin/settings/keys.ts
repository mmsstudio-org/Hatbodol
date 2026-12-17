// HatBadal — site settings, shared key rules.
// The allowlist is the seeded BASIC + TECHNICAL keys.
//
// SECRET_SETTING_KEYS is the explicit list of values that are real
// credentials: they are stored encrypted and masked in the UI. An
// earlier rule matched any key containing "token"/"key"/"password"/
// "secret", which wrongly treated non-secret numeric keys such as
// cleanup_push_token_stale_days as secrets — masking them as
// password inputs and storing the number encrypted. The explicit
// list keeps secrets secret and everything else plain.

import {
  DEFAULT_BASIC_SETTINGS,
  DEFAULT_TECHNICAL_SETTINGS,
} from "@/lib/site-settings";

export const BASIC_KEYS = Object.keys(DEFAULT_BASIC_SETTINGS);
export const TECHNICAL_KEYS = Object.keys(DEFAULT_TECHNICAL_SETTINGS);

export const SECRET_SETTING_KEYS = new Set<string>([
  "telegram_bot_token",
  "telegram_webhook_secret",
  "smtp_password",
  "payment_verify_bearer_key",
  "sms_bearer_key",
]);

export function isSecretKey(key: string): boolean {
  return SECRET_SETTING_KEYS.has(key);
}

export function settingSegment(
  key: string,
): "BASIC" | "TECHNICAL" | null {
  if (BASIC_KEYS.includes(key)) return "BASIC";
  if (TECHNICAL_KEYS.includes(key)) return "TECHNICAL";
  return null;
}
