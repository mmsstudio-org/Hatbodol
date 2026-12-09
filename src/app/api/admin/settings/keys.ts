// HatBodol — site settings, shared key rules.
// The allowlist is the seeded BASIC + TECHNICAL keys. A key is
// secret when its name holds token, key, password or secret — the
// same rule the seed uses for isSecret.

import {
  DEFAULT_BASIC_SETTINGS,
  DEFAULT_TECHNICAL_SETTINGS,
} from "@/lib/site-settings";

export const BASIC_KEYS = Object.keys(DEFAULT_BASIC_SETTINGS);
export const TECHNICAL_KEYS = Object.keys(DEFAULT_TECHNICAL_SETTINGS);

export function isSecretKey(key: string): boolean {
  return (
    key.includes("token") ||
    key.includes("key") ||
    key.includes("password") ||
    key.includes("secret")
  );
}

export function settingSegment(
  key: string,
): "BASIC" | "TECHNICAL" | null {
  if (BASIC_KEYS.includes(key)) return "BASIC";
  if (TECHNICAL_KEYS.includes(key)) return "TECHNICAL";
  return null;
}
