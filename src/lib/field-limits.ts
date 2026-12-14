// HatBodol — central character limits (Batch 2 Step 6).
// One map for site settings and one for blog fields. The admin
// forms use them for maxLength + live counters, and the save APIs
// (settings PATCH, admin blog POST/PATCH, MCP blog_post_create)
// reject over-limit values with a clear error instead of silently
// truncating them.
// Blog numbers reuse the limits the blog APIs and MCP already
// enforced (title 200, excerpt 500, category 60, tag 40, cover URL
// 1000, slug 60); nothing here invents a conflicting one.

import { HOME_COPY_LIMITS } from "@/lib/home-copy";

/** Max characters per site setting key. Number settings (ports,
 *  upload sizes, monthly cost) and the storage provider select have
 *  no entry here — they are not text. */
export const SITE_SETTING_LIMITS: Record<string, number> = {
  // Homepage + footer copy limits come from the registry.
  ...HOME_COPY_LIMITS,
  site_title_bn: 40,
  site_title_en: 40,
  tagline_bn: 120,
  tagline_en: 120,
  hero_headline_bn: 80,
  hero_headline_en: 80,
  colour_accent: 7,
  colour_bg: 7,
  logo_url: 1000,
  contact_email: 200,
  social_facebook_page: 500,
  social_facebook_group: 500,
  social_youtube: 500,
  social_linkedin: 500,
  social_telegram: 500,
  social_instagram: 500,
  social_x: 500,
  favicon_url: 1000,
  // Donation instructions are Tiptap JSON strings now, so the limit
  // is generous; the methods list is one JSON string too.
  donation_payment_bn: 20000,
  donation_payment_en: 20000,
  donation_verify_note_bn: 500,
  donation_verify_note_en: 500,
  donation_payment_methods: 5000,
  // Meetup points list is one JSON string too.
  proposal_meetup_points: 5000,
  telegram_bot_token: 200,
  site_public_url: 500,
  // pub- plus up to 20 digits, or the ca-pub- form: 32 is ample.
  adsense_publisher_id: 32,
  telegram_chat_id: 64,
  telegram_channel_id: 64,
  telegram_webhook_url: 500,
  telegram_webhook_secret: 128,
  smtp_host: 120,
  smtp_user: 120,
  smtp_password: 200,
  smtp_from: 120,
  payment_verify_base_url: 500,
  payment_verify_path: 300,
  payment_verify_bearer_key: 500,
  payment_verify_pkg: 200,
  payment_verify_note: 500,
  sms_base_url: 500,
  sms_send_path: 300,
  sms_bulk_path: 300,
  sms_bearer_key: 500,
};

/** Max characters for a site setting key, or null when the key has
 *  no text limit (numbers, selects, toggles). */
export function settingLimit(key: string): number | null {
  return SITE_SETTING_LIMITS[key] ?? null;
}

/** Blog field limits, matching the values the admin blog API and
 *  MCP blog_post_create already enforced. */
export const BLOG_LIMITS = {
  titleBn: 200,
  titleEn: 200,
  excerpt: 500,
  category: 60,
  authorName: 80,
  tag: 40,
  maxTags: 10,
  coverImageUrl: 1000,
  slug: 60,
} as const;

export interface BlogFieldInput {
  titleBn?: unknown;
  titleEn?: unknown;
  excerpt?: unknown;
  category?: unknown;
  authorName?: unknown;
  tags?: unknown;
  coverImageUrl?: unknown;
}

/** Check blog fields against BLOG_LIMITS. Returns a clear error
 *  message naming the field and its max, or null when all fit.
 *  Only fields present in the input are checked, so PATCH callers
 *  can pass a partial body. */
export function validateBlogFields(input: BlogFieldInput): string | null {
  const check = (label: string, v: unknown, max: number): string | null => {
    if (typeof v === "string" && v.trim().length > max) {
      return `${label} is too long (max ${max} characters)`;
    }
    return null;
  };
  const checks: [string, unknown, number][] = [
    ["Title (Bangla)", input.titleBn, BLOG_LIMITS.titleBn],
    ["Title (English)", input.titleEn, BLOG_LIMITS.titleEn],
    ["Excerpt", input.excerpt, BLOG_LIMITS.excerpt],
    ["Category", input.category, BLOG_LIMITS.category],
    ["Author name", input.authorName, BLOG_LIMITS.authorName],
    ["Cover image URL", input.coverImageUrl, BLOG_LIMITS.coverImageUrl],
  ];
  for (const [label, v, max] of checks) {
    const e = check(label, v, max);
    if (e) return e;
  }
  if (Array.isArray(input.tags)) {
    if (input.tags.length > BLOG_LIMITS.maxTags) {
      return `At most ${BLOG_LIMITS.maxTags} tags`;
    }
    for (const t of input.tags) {
      const e = check("Tag", t, BLOG_LIMITS.tag);
      if (e) return e;
    }
  }
  return null;
}
