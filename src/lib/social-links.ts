// HatBadal — public social links, managed in Site Settings (BASIC,
// Social section). Empty means hidden everywhere. These are public
// URLs, never secrets, so /api/site-info exposes the filled ones.

export const SOCIAL_KEYS = [
  "social_facebook_page",
  "social_facebook_group",
  "social_youtube",
  "social_linkedin",
  "social_telegram",
  "social_instagram",
  "social_x",
] as const;

export type SocialKey = (typeof SOCIAL_KEYS)[number];

export function isSocialKey(key: string): key is SocialKey {
  return (SOCIAL_KEYS as readonly string[]).includes(key);
}

/** Empty is a real choice (hidden). A filled value must be an
 *  https URL. Returns an error message, or null when valid. */
export function validateSocialUrl(value: unknown): string | null {
  if (typeof value !== "string") return "Social link must be text";
  const v = value.trim();
  if (!v) return null;
  let url: URL;
  try {
    url = new URL(v);
  } catch {
    return "Social link must be a full https URL, or empty to hide it";
  }
  if (url.protocol !== "https:") {
    return "Social link must start with https://, or be empty to hide it";
  }
  return null;
}

/** Keep only filled, valid https links for public display. */
export function publicSocialLinks(
  values: Partial<Record<SocialKey, unknown>>,
): Partial<Record<SocialKey, string>> {
  const out: Partial<Record<SocialKey, string>> = {};
  for (const key of SOCIAL_KEYS) {
    const v = values[key];
    if (typeof v === "string" && v.trim() && !validateSocialUrl(v)) {
      out[key] = v.trim();
    }
  }
  return out;
}
