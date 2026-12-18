// HatBadal — site settings API.
// Access (fix batch 4): Super Admin, or a dynamic role granting
// site_settings.basic / site_settings.technical. A plain Admin
// never sees Site Settings. Each segment needs its own permission.
// GET /api/admin/settings — the BASIC and/or TECHNICAL settings the
//   caller may access, plus access flags. Secret values come back
//   DECRYPTED (only to a caller with the technical permission), so
//   the UI shows dots for a set value and reveals it with the eye
//   button; an unset secret comes back "". If decryption fails
//   (wrong ENCRYPTION_KEY) a set secret falls back to its masked
//   form, so it never looks empty.
// PATCH /api/admin/settings { segment, key, value } — writes one
//   setting. Saving is a sensitive action: it needs the 15-minute
//   TOTP window (403 needTwoFactor when expired; the client shows
//   the code modal and retries). Entering the page needs no code.
//   Secrets are encrypted at rest; an empty secret value means
//   "leave the stored value unchanged". Audit-logged.

import { decryptSecret, isEncrypted } from "@/lib/encryption";
import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { settingLimit } from "@/lib/field-limits";
import { isSocialKey, validateSocialUrl } from "@/lib/social-links";
import { validateTelegramSetting } from "@/lib/telegram-validation";
import {
  DEFAULT_BASIC_SETTINGS,
  DEFAULT_TECHNICAL_SETTINGS,
  encryptSettingValue,
  getAllSettings,
  maskSecret,
  setSettingValue,
  type SettingSegment,
} from "@/lib/site-settings";
import {
  BLOG_UPLOAD_DIMENSION_RANGE,
  BLOG_UPLOAD_SIZE_KB_RANGE,
  TUTOR_PHOTO_DIMENSION_RANGE,
  TUTOR_PHOTO_SIZE_KB_RANGE,
  UPLOAD_DIMENSION_RANGE,
  UPLOAD_SIZE_KB_RANGE,
} from "@/lib/storage-providers";
import { normalizeAdsensePublisherId } from "@/lib/seo";
import { RATE_LIMIT_RANGES } from "@/lib/rate-limit-shared";
import { revalidateSettings } from "@/lib/revalidate-public";
import { markStoredFilesAttached } from "@/lib/storage";
import { BASIC_KEYS, TECHNICAL_KEYS, isSecretKey, settingSegment } from "./keys";
import {
  MEETUP_POINTS_SETTING_KEY,
  validateMeetupPoints,
} from "@/lib/meetup-points";

// Numeric settings with an allowed range. Out-of-range saves are
// rejected with a clear error; the form sets the same min/max.
const NUMBER_RANGES: Record<string, { min: number; max: number }> = {
  totp_window_minutes: { min: 5, max: 480 },
  email_test_max_per_hour: { min: 0, max: 1000 },
  email_user_max_per_hour: { min: 0, max: 1000 },
  buyer_sold_delay_hours: { min: 0, max: 24 },
  sold_revert_window_days: { min: 0, max: 30 },
  profile_change_cooldown_days: { min: 0, max: 90 },
  ...RATE_LIMIT_RANGES,
  cleanup_push_token_stale_days: { min: 7, max: 365 },
  cleanup_sold_image_days: { min: 1, max: 365 },
  cleanup_orphan_upload_hours: { min: 0, max: 720 },
  cleanup_notification_read_days: { min: 0, max: 365 },
  cleanup_report_resolved_days: { min: 0, max: 365 },
  account_deletion_grace_days: { min: 0, max: 90 },
  upload_max_dimension: UPLOAD_DIMENSION_RANGE,
  upload_max_size_kb: UPLOAD_SIZE_KB_RANGE,
  tutor_photo_dimension: TUTOR_PHOTO_DIMENSION_RANGE,
  tutor_photo_max_size_kb: TUTOR_PHOTO_SIZE_KB_RANGE,
  blog_upload_max_dimension: BLOG_UPLOAD_DIMENSION_RANGE,
  blog_upload_max_size_kb: BLOG_UPLOAD_SIZE_KB_RANGE,
};

export async function GET() {
  const gate = await adminSession({
    permission: ["site_settings.basic", "site_settings.technical"],
  });
  if (!gate.ok) return gate.response;
  const access = {
    basic: gate.session.permissions.includes("site_settings.basic"),
    technical: gate.session.permissions.includes("site_settings.technical"),
  };
  const all = await getAllSettings();
  const shape = (keys: string[], segment: SettingSegment) =>
    keys.map((key) => {
      const row = all[`${segment}:${key}`];
      const secret = isSecretKey(key);
      // The value column is Prisma Json; in practice settings hold
      // a string, number or boolean.
      const defaults =
        segment === "BASIC"
          ? DEFAULT_BASIC_SETTINGS
          : DEFAULT_TECHNICAL_SETTINGS;
      const raw = (row ? row.value : (defaults[key] ?? null)) as
        | string
        | number
        | boolean
        | null;
      let value: string | number | boolean | null = raw;
      // A value stored encrypted is always decrypted for display, even
      // if the key is no longer secret (e.g. a numeric key that used to
      // match the old heuristic). Numbers are returned as numbers so
      // number inputs render correctly.
      if (typeof raw === "string" && isEncrypted(raw)) {
        const def = defaults[key];
        try {
          const plain = decryptSecret(raw);
          value = typeof def === "number" ? Number(plain) : plain;
        } catch {
          value = secret ? maskSecret(raw) : raw;
        }
      } else if (secret) {
        if (raw === null || raw === "") {
          value = "";
        } else {
          const s = String(raw);
          try {
            value = isEncrypted(s) ? decryptSecret(s) : s;
          } catch {
            value = maskSecret(s);
          }
        }
      }
      return { key, segment, isSecret: secret, value };
    });
  return Response.json({
    basic: access.basic ? shape(BASIC_KEYS, "BASIC") : [],
    technical: access.technical ? shape(TECHNICAL_KEYS, "TECHNICAL") : [],
    access,
  });
}

export async function PATCH(request: Request) {
  const gate = await adminSession({
    permission: ["site_settings.basic", "site_settings.technical"],
  });
  if (!gate.ok) return gate.response;
  let body: { segment?: unknown; key?: unknown; value?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const key = typeof body.key === "string" ? body.key.trim() : "";
  const segment =
    typeof body.segment === "string" ? body.segment.trim() : "";
  const expected = settingSegment(key);
  if (!expected || segment !== expected) {
    return Response.json({ error: "unknown setting key" }, { status: 400 });
  }
  const segmentPermission =
    expected === "BASIC" ? "site_settings.basic" : "site_settings.technical";
  if (!gate.session.permissions.includes(segmentPermission)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  // Saving settings is a sensitive action: the 15-minute TOTP
  // window must be open. The client shows the code modal on
  // needTwoFactor and retries the same save.
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  const secret = isSecretKey(key);
  let value = body.value;
  // AdSense publisher ID: empty clears it (ads.txt then carries no
  // seller line). A non-empty value must normalise to pub- plus
  // digits, and the normalised form is what gets stored, so the
  // admin always sees the exact ID ads.txt publishes.
  if (key === "adsense_publisher_id") {
    if (typeof value !== "string") {
      return Response.json({ error: "invalid value" }, { status: 400 });
    }
    if (value.trim() === "") {
      value = "";
    } else {
      const normalized = normalizeAdsensePublisherId(value);
      if (!normalized) {
        return Response.json(
          {
            error:
              "adsense_publisher_id must look like pub- followed by digits",
          },
          { status: 400 },
        );
      }
      value = normalized;
    }
  }
  // Meetup points save strict: every row needs both labels within
  // the caps, so a half-typed row is rejected with a clear error
  // instead of silently dropping out of the proposal modal. The
  // TOTP gate above runs first, so save behaviour is unchanged.
  if (key === MEETUP_POINTS_SETTING_KEY) {
    const meetupError = validateMeetupPoints(value);
    if (meetupError) {
      return Response.json({ error: meetupError }, { status: 400 });
    }
  }
  if (isSocialKey(key)) {
    const socialError = validateSocialUrl(value);
    if (socialError) {
      return Response.json({ error: socialError }, { status: 400 });
    }
  }
  // Telegram fields: a malformed token / chat id / webhook URL is
  // rejected before it is written, so a bad value can never break
  // the bot silently. Empty is allowed (clears / keeps).
  if (key.startsWith("telegram_")) {
    const telegramError = validateTelegramSetting(key, value);
    if (telegramError) {
      return Response.json({ error: telegramError.en }, { status: 400 });
    }
  }
  const range = NUMBER_RANGES[key];
  if (range) {
    const n = Number(value);
    if (
      !Number.isFinite(n) ||
      !Number.isInteger(n) ||
      n < range.min ||
      n > range.max
    ) {
      return Response.json(
        { error: `${key} must be between ${range.min} and ${range.max}` },
        { status: 400 },
      );
    }
  }
  // Server-side length check from the central limits map (the form
  // also enforces maxLength). Over-long values are rejected with a
  // clear error, never silently truncated.
  if (typeof value === "string") {
    const limit = settingLimit(key);
    if (limit !== null && value.length > limit) {
      return Response.json(
        { error: `${key} is too long (max ${limit} characters)` },
        { status: 400 },
      );
    }
  }
  if (secret) {
    // Empty secret input keeps the stored value (the client sends
    // the masked display value, which must never be stored).
    if (value === "" || value === null || value === undefined) {
      return Response.json({ ok: true, unchanged: true });
    }
    if (typeof value !== "string" || value.includes("•")) {
      return Response.json({ error: "invalid secret value" }, { status: 400 });
    }
    await setSettingValue(
      expected,
      key,
      encryptSettingValue(value),
      gate.session.user.id,
      true,
    );
  } else {
    if (
      typeof value !== "string" &&
      typeof value !== "number" &&
      typeof value !== "boolean"
    ) {
      return Response.json({ error: "invalid value" }, { status: 400 });
    }
    await setSettingValue(
      expected,
      key,
      value,
      gate.session.user.id,
      false,
    );
  }
  // Orphan tracking: an image URL saved into a setting (manual
  // logo URL, rich-text donation instructions) attaches its file.
  if (!secret && typeof value === "string") {
    await markStoredFilesAttached({
      content: value,
      attachedType: "SiteSetting",
      attachedId: `${expected}:${key}`,
    });
  }
  // Expire cached public reads (homepage/footer copy) at once.
  revalidateSettings();
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "settings.update",
      entityType: "SiteSetting",
      entityId: `${expected}:${key}`,
      details: { secret },
    },
  });
  return Response.json({ ok: true });
}
