// HatBadal — Site Settings.
// Everything public-facing that used to be static copy lives in the
// SiteSetting table, in two segments:
//   BASIC: site titles, headlines, landing copy, section cards,
//          colours, logoUrl, faviconUrl, support texts.
//   TECHNICAL: bKash number, API keys, storage refs, Telegram refs.
// Reads are cached in memory with a short TTL and can be purged from
// Site Settings (Purge Cache button) or by calling purgeSettingsCache().
// Secrets (isSecret) are never returned to the client; API routes
// return them masked. Env values win over DB for secrets when set.

import { cache } from "react";
import db from "@/lib/db";
import { decryptSecret, encryptSecret, isEncrypted } from "@/lib/encryption";
import {
  DEFAULT_MEETUP_POINTS,
  meetupPointsJson,
} from "@/lib/meetup-points";
import { HOME_COPY_SETTING_DEFAULTS } from "@/lib/home-copy";
import { RATE_LIMIT_SETTING_DEFAULTS } from "@/lib/rate-limit-shared";

export type SettingSegment = "BASIC" | "TECHNICAL" | "SYSTEM";

export interface SiteSettingRow {
  key: string;
  value: unknown;
  isSecret: boolean;
}

// Highest cache in the app: settings change rarely, so the cache
// lives for up to 7 days. The Purge Cache button in Site Settings
// (and purgeSettingsCache() here) invalidates it immediately after
// any change, so a long TTL never serves stale settings for long.
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

let cacheAt = 0;
let cached: Record<string, SiteSettingRow> | null = null;

export function purgeSettingsCache(): void {
  cached = null;
  cacheAt = 0;
  // Callers in route handlers / MCP tools also expire the
  // Next.js cache tags (revalidateSettings in
  // src/lib/revalidate-public.ts). It cannot happen here: this
  // module is reachable from a client component through
  // storage-providers, and next/cache is server-only.
}

/** Mask a secret value for display, e.g. "abcd...wxyz" or "••••". */
export function maskSecret(value: unknown): string {
  const s = String(value ?? "");
  if (s.length <= 8) return "••••••••";
  return `${s.slice(0, 4)}…${s.slice(-4)}`;
}

export async function getAllSettings(): Promise<
  Record<string, SiteSettingRow>
> {
  const now = Date.now();
  if (cached && now - cacheAt < TTL_MS) return cached;
  const rows = await db.siteSetting.findMany();
  const out: Record<string, SiteSettingRow> = {};
  for (const r of rows) {
    out[`${r.segment}:${r.key}`] = {
      key: r.key,
      value: r.value,
      isSecret: r.isSecret,
    };
  }
  cached = out;
  cacheAt = now;
  return out;
}

export const getSiteSettings = cache(getAllSettings);

/** Read a secret setting (isSecret rows are stored encrypted with
 *  ENCRYPTION_KEY). Returns the decrypted value, server-side only.
 *  Never call this from client code. */
export async function getSecretSetting(
  segment: SettingSegment,
  key: string,
  fallback = "",
): Promise<string> {
  const all = await getAllSettings();
  const row = all[`${segment}:${key}`];
  if (!row || row.value === undefined || row.value === null) return fallback;
  const raw = String(row.value);
  if (!raw) return fallback;
  return isEncrypted(raw) ? decryptSecret(raw) : raw;
}

/** Encrypt a value before storing it as a secret setting. */
export function encryptSettingValue(plain: string): string {
  return encryptSecret(plain);
}

/** Read one setting, with an env fallback for secrets/technical keys. */
export async function getSetting<T>(
  segment: SettingSegment,
  key: string,
  fallback: T,
  envName?: string,
): Promise<T> {
  if (envName && process.env[envName]) {
    return process.env[envName] as T;
  }
  const all = await getAllSettings();
  const row = all[`${segment}:${key}`];
  if (row === undefined || row.value === undefined || row.value === null) {
    return fallback;
  }
  const v = row.value;
  // Legacy safety: a value that was stored encrypted (a key the old
  // secret heuristic matched) is decrypted transparently, so reads
  // keep working even before the row is re-saved.
  if (typeof v === "string" && isEncrypted(v)) {
    try {
      const plain = decryptSecret(v);
      return (typeof fallback === "number" ? Number(plain) : plain) as T;
    } catch {
      return fallback;
    }
  }
  return v as T;
}

/** Read the phone-verification toggle (TECHNICAL setting, default OFF). */
export async function isPhoneVerificationRequired(): Promise<boolean> {
  return getSetting<boolean>(
    "TECHNICAL",
    "phone_verification_required",
    false,
  );
}

/** A setting value can be a real boolean or the string "true"/"false"
 *  (an old manual write). Normalise both to a boolean. */
export function toBool(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.trim().toLowerCase() === "true";
  if (typeof value === "number") return value !== 0;
  return false;
}

/** TOTP for plain users: is it enabled at all (TECHNICAL, default OFF).
 *  Admins and Super Admins always need TOTP, whatever this says. */
export async function isTotpForUsersEnabled(): Promise<boolean> {
  return toBool(
    await getSetting<unknown>("TECHNICAL", "two_factor_for_users", false),
  );
}

/** TOTP for plain users: must they set it up, or is it optional
 *  (TECHNICAL, default OFF = optional). */
export async function isTotpForUsersRequired(): Promise<boolean> {
  return toBool(
    await getSetting<unknown>(
      "TECHNICAL",
      "two_factor_users_required",
      false,
    ),
  );
}

/** Write one setting value (upsert) and purge the settings cache.
 *  Pass isSecret to mark the row secret (stored encrypted by the
 *  caller for secret values). */
export async function setSettingValue(
  segment: SettingSegment,
  key: string,
  value: unknown,
  updatedById?: string | null,
  isSecret?: boolean,
): Promise<void> {
  await db.siteSetting.upsert({
    where: { segment_key: { segment, key } },
    update: {
      value: value as never,
      updatedById: updatedById ?? null,
      ...(isSecret !== undefined ? { isSecret } : {}),
    },
    create: {
      segment,
      key,
      value: value as never,
      updatedById: updatedById ?? null,
      ...(isSecret !== undefined ? { isSecret } : {}),
    },
  });
  purgeSettingsCache();
}

/** Public (non-secret) BASIC settings for the landing page and shells. */
export async function getPublicSettings(): Promise<Record<string, unknown>> {
  const all = await getAllSettings();
  const out: Record<string, unknown> = {};
  for (const [fullKey, row] of Object.entries(all)) {
    if (fullKey.startsWith("BASIC:") && !row.isSecret) {
      out[row.key] = row.value;
    }
  }
  return out;
}

/** Default BASIC settings, seeded on first setup (see prisma/seed.ts). */
export const DEFAULT_BASIC_SETTINGS: Record<string, unknown> = {
  // Homepage + footer copy (site_title_*, tagline_* and
  // hero_headline_* included): every public sentence is a BASIC
  // setting pair, defaults in src/lib/home-copy.ts.
  ...HOME_COPY_SETTING_DEFAULTS,
  colour_accent: "#1F5A44",
  colour_bg: "#FAF7F0",
  logo_url: "/logo.png",
  favicon_url: "/favicon.ico",
  contact_email: "",
  // Public social links (Social section). Empty = hidden in the
  // footer. Public URLs only, exposed via /api/site-info.
  social_facebook_page: "",
  social_facebook_group: "",
  social_youtube: "",
  social_linkedin: "",
  social_telegram: "",
  social_instagram: "",
  social_x: "",
  // Donation payment instructions (Batch 2 Step 8): the exact text
  // the admin writes here is what the support page shows, so donors
  // can pay and leave. Stored as Tiptap JSON (rich text) since the
  // donations rework. Empty means the support page shows only the
  // payment numbers, or a "not set yet" note when nothing is set.
  donation_payment_bn: "",
  donation_payment_en: "",
  // Note shown under the "verify payment" button on the support
  // page (plain text, either language). Empty means no note.
  donation_verify_note_bn: "",
  donation_verify_note_en: "",
  // Proposal meetup points: a dynamic list of Bangla + English label
  // pairs shown as chips in the proposal modal (see
  // src/lib/meetup-points.ts). BASIC because the labels are public
  // copy with no secret in them. Seeded with the four points the
  // modal used to hardcode; an empty list is a real choice and the
  // modal then offers only the custom place input.
  proposal_meetup_points: meetupPointsJson(DEFAULT_MEETUP_POINTS),
  // Top marquee notice bar (admin Notifications panel).
  // Homepage hero stats row. Default ON; admin can hide it
  // while user/listing counts are still small.
  show_home_stats: true,
  marquee_enabled: false,
  marquee_text_bn: "",
  marquee_text_en: "",
  marquee_link: "",
  marquee_speed_seconds: 30,
  marquee_starts_at: "",
  marquee_ends_at: "",
};

export const DEFAULT_TECHNICAL_SETTINGS: Record<string, unknown> = {
  // Donations (manual, no verification — Batch 2 Step 8). The
  // payment methods are a dynamic list [{ label, number, name? }]
  // stored as one JSON setting; the support page shows only entries
  // with a number (see src/lib/donation-methods.ts).
  donation_payment_methods: JSON.stringify([
    { label: "bKash", number: "" },
    { label: "Nagad", number: "" },
  ]),
  // Public site URL for links sent outside the site (Telegram
  // View Product buttons, email links). Deployed domain or tunnel
  // URL. Empty falls back to NEXTAUTH_URL.
  site_public_url: "",
  // Google AdSense publisher ID for /ads.txt, e.g. pub- followed
  // by digits (the ca-pub- form from ad code is accepted and
  // normalised). Public by design, not a secret: ads.txt exists
  // so anyone can verify the authorized seller. Empty serves a
  // comment-only ads.txt with no seller line.
  adsense_publisher_id: "",
  // Telegram (bot is created later; token/chat/channel are set here)
  telegram_bot_token: "",
  telegram_chat_id: "",
  telegram_channel_id: "",
  // Channel posting (Fix batch 3): when ON, an approved listing is
  // also posted to telegram_channel_id with public info only
  // (photo, title, description, price, View button). OFF by
  // default: the channel gets nothing until the admin turns it on.
  telegram_channel_enabled: false,
  // One-click webhook setup (Fix batch 3): the URL registered with
  // Telegram. Empty means the UI prefills NEXTAUTH_URL +
  // /api/telegram/webhook. Saved by the section Save button, and
  // also updated by a successful "Set webhook" press.
  telegram_webhook_url: "",
  // Secret Telegram sends with the webhook (X-Telegram-Bot-Api-Secret-Token
  // header or ?secret=). Empty means the webhook accepts without
  // verification; set it once the bot exists (see docs/telegram.md).
  telegram_webhook_secret: "",
  // SMTP (all mail goes through these settings, never env)
  smtp_host: "",
  smtp_port: 587,
  smtp_user: "",
  smtp_password: "",
  smtp_from: "",
  email_notifications_enabled: false,
  email_event_new_proposal: false,
  email_event_proposal_accepted: false,
  email_event_tutor_contact: false,
  email_event_tutor_application: false,
  email_event_tutor_match: false,
  email_event_listing_approved: false,
  email_event_listing_rejected: false,
  // Hourly email caps, admin-editable in Technical > SMTP.
  // 0 disables the cap.
  email_test_max_per_hour: 50,
  email_user_max_per_hour: 20,
  // Storage — a dynamic list of S3-compatible providers (fix
  // batch 5), stored as one JSON setting (storage_providers) and
  // edited through its own API, not the generic settings PATCH, so
  // it is deliberately NOT in these defaults (see
  // src/lib/storage-providers.ts).
  // Upload limits: the frontend shrinks images to these before
  // upload and the backend cross-checks / re-optimises to the same
  // numbers, converting to WebP. One max dimension (px) caps the
  // longer side; max size is in KB (see
  // src/lib/storage-providers.ts).
  upload_max_dimension: 1000,
  upload_max_size_kb: 200,
  upload_max_photos: 4,
  upload_quality: 82,
  // Google Drive image option in the post flow. Default ON;
  // when OFF, only uploads are offered and new Drive images are
  // rejected server-side. Existing Drive images keep showing.
  upload_drive_enabled: true,
  // Tutor profile photo: upload only, fixed square. Dimension is
  // the exact square side in px; size cap in KB.
  tutor_photo_dimension: 300,
  tutor_photo_max_size_kb: 15,
  // Blog cover/inline images: wider default for 2:1 covers.
  blog_upload_max_dimension: 2048,
  blog_upload_max_size_kb: 200,
  listing_edit_requires_review: true,
  tutor_sensitive_change_requires_review: true,
  // MMS payment verification. Everything is configured by the
  // Super Admin; no endpoint or credential is prefilled. The
  // optional bearer key is stored encrypted (the key name marks it
  // secret). When enabled, donation verification runs server-side.
  payment_verify_enabled: false,
  payment_verify_base_url: "",
  payment_verify_path: "",
  payment_verify_bearer_key: "",
  payment_verify_pkg: "",
  payment_verify_note: "",
  // Tutor fee packages are table-backed (TutorFeePackage) and
  // edited in Admin > Tutors / Site Settings > Tutors.
  // Relay-compatible SMS gateway. Everything is configured by the
  // Super Admin; no endpoint or credential is prefilled. The
  // bearer key is stored encrypted (the key name marks it secret).
  sms_base_url: "",
  sms_send_path: "",
  sms_bulk_path: "",
  sms_bearer_key: "",
  // Phone numbers: when ON, a saved phone must be verified before it
  // counts as phone verified. When OFF (default), a saved phone just
  // works. With SMS configured, users verify by OTP; otherwise an
  // admin marks a phone verified manually.
  phone_verification_required: false,
  // TOTP / 2FA for plain users (Batch 2 Step 2). Admins and Super
  // Admins always need TOTP, whatever these say.
  // two_factor_for_users: users get TOTP at all.
  // two_factor_users_required: users MUST set it up (no Skip).
  two_factor_for_users: false,
  two_factor_users_required: false,
  // Sensitive-action window after a successful TOTP check,
  // in minutes (default 15, admin range 5..480).
  totp_window_minutes: 15,
  // Garbage cleanup retention (see src/lib/cleanup.ts). Push
  // tokens not seen for this many days are deleted; sold listing
  // images are deleted this many days after the sale.
  // Firebase Analytics collection. Default ON; admin can switch
  // collection off without removing the measurement ID env var.
  analytics_enabled: true,
  // Firebase Performance Monitoring. Default ON; automatic
  // page-load/network traces plus post/proposal custom traces.
  performance_enabled: true,
  // Buyer sold-mark delay: after the seller accepts/reserves, the
  // buyer must wait this many hours before they can mark the deal
  // sold, so a buyer cannot close a deal that never happened. The
  // seller can mark sold at any time. 0 turns the delay off.
  buyer_sold_delay_hours: 2,
  // Days after a sale is marked sold during which seller/admin may
  // revert it to ACTIVE (default 3 = 72 hours). Sold images are
  // cleaned up later, so reverting after that would reopen a
  // listing with no photos. 0 means no time limit.
  sold_revert_window_days: 3,
  // Days a user must wait between display-name changes, and
  // separately between area changes. First set is always free.
  // 0 turns the cooldown off. Admin edits bypass it.
  profile_change_cooldown_days: 7,
  // OTP + API rate limits (see src/lib/rate-limit-shared.ts for
  // every key, default and range; 0 turns one limit off).
  ...RATE_LIMIT_SETTING_DEFAULTS,
  cleanup_push_token_stale_days: 90,
  cleanup_sold_image_days: 30,
  // Orphan uploads: a photo uploaded but never saved into a
  // listing, blog post, gallery item or logo/favicon is deleted
  // after this many hours (0 turns orphan cleanup off).
  cleanup_orphan_upload_hours: 24,
  // Personal notifications older than this many days are deleted
  // by the cleanup cron, read or unread (0 turns it off). System
  // notices are never auto-deleted; expiry only hides them.
  cleanup_notification_read_days: 90,
  // Resolved/dismissed reports deleted after this many days
  // (0 turns it off). Open reports are never auto-deleted.
  cleanup_report_resolved_days: 90,
  // Soft account deletion grace period in days (0 = purge at once).
  account_deletion_grace_days: 7,
};

/** Buyer sold-mark delay in whole hours (TECHNICAL, default 2,
 *  clamped to 0..24; 0 means no delay). */
export async function getBuyerSoldDelayHours(): Promise<number> {
  const raw = await getSetting<unknown>(
    "TECHNICAL",
    "buyer_sold_delay_hours",
    2,
  );
  const n = Number(raw);
  if (!Number.isFinite(n)) return 2;
  return Math.min(24, Math.max(0, Math.round(n)));
}

/** TOTP sensitive-action window in whole minutes (TECHNICAL,
 *  default 15, clamped 5..480). */
export async function getTotpWindowMinutes(): Promise<number> {
  const raw = await getSetting<unknown>("TECHNICAL", "totp_window_minutes", 15);
  const n = Number(raw);
  if (!Number.isFinite(n)) return 15;
  return Math.min(480, Math.max(5, Math.round(n)));
}

/** Hourly email cap from Technical > SMTP settings. 0 disables
 * the cap. Invalid stored values fall back to the default. */
export async function getEmailHourlyCap(
  key: "email_test_max_per_hour" | "email_user_max_per_hour",
  fallback: number,
): Promise<number> {
  const raw = await getSetting<unknown>("TECHNICAL", key, fallback);
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(1000, Math.round(n));
}

/** Sold-revert window in whole days (TECHNICAL, default 3,
 *  clamped 0..30; 0 means no time limit). */
export async function getSoldRevertWindowDays(): Promise<number> {
  const raw = await getSetting<unknown>(
    "TECHNICAL",
    "sold_revert_window_days",
    3,
  );
  const n = Number(raw);
  if (!Number.isFinite(n)) return 3;
  return Math.min(30, Math.max(0, Math.round(n)));
}

/** Name/area change cooldown in whole days (TECHNICAL, default 7,
 *  clamped 0..90; 0 means no cooldown). */
export async function getProfileChangeCooldownDays(): Promise<number> {
  const raw = await getSetting<unknown>(
    "TECHNICAL",
    "profile_change_cooldown_days",
    7,
  );
  const n = Number(raw);
  if (!Number.isFinite(n)) return 7;
  return Math.min(90, Math.max(0, Math.round(n)));
}
