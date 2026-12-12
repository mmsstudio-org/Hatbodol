// HatBodol — site settings page. Super Admin, or a dynamic role
// granting site_settings.basic / .technical (the API enforces it;
// sections without access simply do not render). Entering the
// page needs no 2FA code; SAVING is a sensitive action and asks
// through the TOTP modal when the 15-minute window has expired,
// then retries the same save. Section cards pack in two masonry
// columns on desktop (natural height, no stretched empty space),
// stacked on mobile, with a sticky section index on top that
// smooth-scrolls to each card. Save is per section. Secrets show
// masked and stay unchanged when left empty. Logo / favicon
// upload replaces the old file. Purge Cache clears the 7-day
// settings cache. Character limits come from the central map in
// src/lib/field-limits.ts and show as a live counter.

"use client";

import { toast } from "react-toastify";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { num, useLang, useT2 } from "@/lib/i18n";
import { settingLimit } from "@/lib/field-limits";
import { isValidTiptapDoc } from "@/lib/blog";
import { Banner, Btn, Icon, Switch } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import RichTextEditor from "@/app/admin/blog/_components/RichTextEditor";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import DonationMethodsEditor from "./DonationMethodsEditor";

interface SettingRow {
  key: string;
  segment: "BASIC" | "TECHNICAL";
  isSecret: boolean;
  value: string | number | boolean | null;
}

interface SettingsSection {
  id: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  keys: string[];
}

const LABELS: Record<string, [string, string]> = {
  site_title_bn: ["সাইটের নাম (বাংলা)", "Site title (Bangla)"],
  site_title_en: ["সাইটের নাম (English)", "Site title (English)"],
  tagline_bn: ["ট্যাগলাইন (বাংলা)", "Tagline (Bangla)"],
  tagline_en: ["ট্যাগলাইন (English)", "Tagline (English)"],
  hero_headline_bn: ["হিরো শিরোনাম (বাংলা)", "Hero headline (Bangla)"],
  hero_headline_en: ["হিরো শিরোনাম (English)", "Hero headline (English)"],
  colour_accent: ["অ্যাকসেন্ট রং", "Accent colour"],
  colour_bg: ["পটভূমির রং", "Background colour"],
  logo_url: ["লোগো", "Logo"],
  favicon_url: ["ফেভিকন", "Favicon"],
  donation_payment_bn: ["অনুদানের নির্দেশনা (বাংলা)", "Donation payment instructions (Bangla)"],
  donation_payment_en: ["অনুদানের নির্দেশনা (English)", "Donation payment instructions (English)"],
  donation_verify_note_bn: ["ভেরিফাই নোট (বাংলা)", "Verify note (Bangla)"],
  donation_verify_note_en: ["ভেরিফাই নোট (English)", "Verify note (English)"],
  donation_payment_methods: ["পেমেন্ট মাধ্যম", "Payment methods"],
  telegram_bot_token: ["টেলিগ্রাম বট টোকেন", "Telegram bot token"],
  telegram_chat_id: ["টেলিগ্রাম চ্যাট আইডি", "Telegram chat ID"],
  telegram_channel_id: ["টেলিগ্রাম চ্যানেল আইডি", "Telegram channel ID"],
  telegram_channel_enabled: ["চ্যানেলে বিজ্ঞাপন পোস্ট করুন", "Post listings to the channel"],
  telegram_webhook_url: ["ওয়েবহুক URL", "Webhook URL"],
  telegram_webhook_secret: ["টেলিগ্রাম ওয়েবহুক সিক্রেট", "Telegram webhook secret"],
  smtp_host: ["SMTP হোস্ট", "SMTP host"],
  smtp_port: ["SMTP পোর্ট", "SMTP port"],
  smtp_user: ["SMTP ব্যবহারকারী", "SMTP user"],
  smtp_password: ["SMTP পাসওয়ার্ড", "SMTP password"],
  smtp_from: ["SMTP প্রেরক", "SMTP from"],
  storage_provider: ["স্টোরেজ প্রোভাইডার", "Storage provider"],
  storage_endpoint: ["স্টোরেজ এন্ডপয়েন্ট", "Storage endpoint"],
  storage_region: ["স্টোরেজ রিজিয়ন", "Storage region"],
  storage_bucket: ["স্টোরেজ বাকেট", "Storage bucket"],
  storage_access_key_id: ["স্টোরেজ অ্যাক্সেস কী", "Storage access key ID"],
  storage_secret_access_key: ["স্টোরেজ সিক্রেট কী", "Storage secret key"],
  storage_public_base_url: ["স্টোরেজ পাবলিক বেস URL", "Storage public base URL"],
  upload_max_width: ["আপলোড সর্বোচ্চ প্রস্থ (px)", "Upload max width (px)"],
  upload_max_height: ["আপলোড সর্বোচ্চ উচ্চতা (px)", "Upload max height (px)"],
  upload_max_bytes: ["আপলোড সর্বোচ্চ সাইজ (বাইট)", "Upload max size (bytes)"],
  upload_max_photos: ["প্রতি বিজ্ঞাপনে ছবি", "Photos per listing"],
  phone_verification_required: ["ফোন যাচাই বাধ্যতামূলক", "Phone verification required"],
  two_factor_for_users: ["ব্যবহারকারীদের জন্য দুই ধাপের যাচাইকরণ", "Two-step verification for users"],
  two_factor_users_required: ["ব্যবহারকারীদের জন্য বাধ্যতামূলক", "Required for users"],
};

// Every setting key lives in exactly one card. The Donations card
// holds the dynamic payment methods list and the rich-text payment
// instructions. Each card has a one-line description so the admin
// knows what the section controls before touching a field.
const SECTIONS: SettingsSection[] = [
  {
    id: "identity",
    titleBn: "সাইট পরিচয়",
    titleEn: "Site identity",
    descBn: "সাইটের নাম ও ট্যাগলাইন — হোমপেজ ও ব্রাউজার ট্যাবে দেখায়",
    descEn: "Site name and tagline, shown on the homepage and browser tab",
    keys: ["site_title_bn", "site_title_en", "tagline_bn", "tagline_en"],
  },
  {
    id: "homepage",
    titleBn: "হোমপেজ",
    titleEn: "Homepage",
    descBn: "হোমপেজের মূল শিরোনাম",
    descEn: "The main headline on the homepage",
    keys: ["hero_headline_bn", "hero_headline_en"],
  },
  {
    id: "colours",
    titleBn: "রং",
    titleEn: "Colours",
    descBn: "সাইটের মূল রং",
    descEn: "The site's main colours",
    keys: ["colour_accent", "colour_bg"],
  },
  {
    id: "logo",
    titleBn: "লোগো / ফেভিকন",
    titleEn: "Logo / Favicon",
    descBn: "লোগো ও ফেভিকন — আপলোড করলে পুরনো ফাইল মুছে যাবে",
    descEn: "Logo and favicon — uploading replaces the old file",
    keys: ["logo_url", "favicon_url"],
  },
  {
    id: "donations",
    titleBn: "ডোনেশন",
    titleEn: "Donations",
    descBn: "অনুদানের মাধ্যম ও নির্দেশনা — সাপোর্ট পাতায় যা দেখাবে",
    descEn: "Payment methods and instructions, as shown on the support page",
    keys: [
      "donation_payment_methods",
      "donation_payment_bn",
      "donation_payment_en",
      "donation_verify_note_bn",
      "donation_verify_note_en",
    ],
  },
  {
    id: "telegram",
    titleBn: "টেলিগ্রাম",
    titleEn: "Telegram",
    descBn: "Telegram বট — অনুমোদনের মেসেজ ও বাটন",
    descEn: "Telegram bot for approval messages and buttons",
    keys: [
      "telegram_bot_token",
      "telegram_chat_id",
      "telegram_channel_id",
      "telegram_channel_enabled",
      "telegram_webhook_url",
      "telegram_webhook_secret",
    ],
  },
  {
    id: "smtp",
    titleBn: "SMTP",
    titleEn: "SMTP",
    descBn: "ইমেইল পাঠানোর সার্ভার সেটিংস",
    descEn: "Mail server settings for outgoing email",
    keys: ["smtp_host", "smtp_port", "smtp_user", "smtp_password", "smtp_from"],
  },
  {
    id: "storage",
    titleBn: "স্টোরেজ",
    titleEn: "Storage",
    descBn: "ছবি আপলোডের স্টোরেজ (S3 সামঞ্জস্যপূর্ণ)",
    descEn: "Image upload storage (S3-compatible)",
    keys: [
      "storage_provider",
      "storage_endpoint",
      "storage_region",
      "storage_bucket",
      "storage_access_key_id",
      "storage_secret_access_key",
      "storage_public_base_url",
      "upload_max_width",
      "upload_max_height",
      "upload_max_bytes",
      "upload_max_photos",
    ],
  },
  {
    id: "phone",
    titleBn: "ফোন",
    titleEn: "Phone",
    descBn: "ফোন নম্বর যাচাইয়ের নিয়ম",
    descEn: "Phone number verification rules",
    keys: ["phone_verification_required"],
  },
  {
    id: "twofa",
    titleBn: "দুই ধাপের যাচাইকরণ",
    titleEn: "Two-step verification",
    descBn: "দুই ধাপের যাচাইকরণ — ব্যবহারকারীদের জন্য",
    descEn: "Two-step verification for users",
    keys: ["two_factor_for_users", "two_factor_users_required"],
  },
];

const TEXTAREA_KEYS = new Set(["tagline_bn", "tagline_en", "donation_verify_note_bn", "donation_verify_note_en"]);

/** A stored donation-instruction value as a Tiptap document for the
 *  editor. Stored values are Tiptap JSON; a legacy plain-text value
 *  becomes one paragraph so nothing the admin wrote before is lost. */
function richTextFromStored(value: string): Record<string, unknown> {
  if (!value) {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }
  try {
    const parsed: unknown = JSON.parse(value);
    if (isValidTiptapDoc(parsed)) return parsed;
  } catch {
    // Not JSON: fall through to the plain-text paragraph below.
  }
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: value }],
      },
    ],
  };
}
const COLOR_KEYS = new Set(["colour_accent", "colour_bg"]);

function fieldLabel(key: string, x: (bn: string, en: string) => string) {
  const l = LABELS[key];
  return l ? x(l[0], l[1]) : key;
}

interface TelegramWebhookStatus {
  url: string | null;
  pending_update_count: number | null;
  last_error_message: string | null;
  default_url: string | null;
}

export default function AdminSettings() {
  const x = useT2();
  const lang = useLang();
  const { status } = useSession();
  const [basic, setBasic] = useState<SettingRow[]>([]);
  const [technical, setTechnical] = useState<SettingRow[]>([]);
  // Which segments the caller may see/save (from the API). A plain
  // Admin has neither and gets the forbidden card.
  const [access, setAccess] = useState({ basic: false, technical: false });
  // Set when a save answers needTwoFactor: the TOTP modal opens,
  // and a correct code retries the exact same action.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [edits, setEdits] = useState<Record<string, string | number | boolean>>({});
  const [saving, setSaving] = useState(false);
  const [purging, setPurging] = useState(false);
  const [testingStorage, setTestingStorage] = useState(false);
  const [storageTest, setStorageTest] = useState<string | null>(null);
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [telegramTest, setTelegramTest] = useState<string | null>(null);
  const [webhookStatus, setWebhookStatus] =
    useState<TelegramWebhookStatus | null>(null);
  const [settingWebhook, setSettingWebhook] = useState(false);
  const [webhookSet, setWebhookSet] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  // Per-field eye state for secret inputs (SMTP password, storage
  // secret key, Telegram token…): masked by default, real value on
  // tap. Never persisted anywhere.
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/admin/settings")
      .then((res) => {
        if (res.status === 403) {
          if (!cancelled) setForbidden(true);
          throw new Error("forbidden");
        }
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as {
          basic: SettingRow[];
          technical: SettingRow[];
          access?: { basic: boolean; technical: boolean };
        };
        setBasic(data.basic);
        setTechnical(data.technical);
        if (data.access) setAccess(data.access);
        setEdits({});
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status, refreshKey]);

  // Current Telegram webhook state (getWebhookInfo), loaded when
  // this section renders. Its default_url prefills the webhook URL
  // field while the stored setting is empty.
  const loadWebhookStatus = () => {
    fetch("/api/admin/settings/telegram-webhook-status")
      .then((res) => {
        if (!res.ok) throw new Error("status failed");
        return res.json();
      })
      .then((d) => {
        setWebhookStatus(d as TelegramWebhookStatus);
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    if (status !== "authenticated" || !access.technical) return;
    let cancelled = false;
    fetch("/api/admin/settings/telegram-webhook-status")
      .then((res) => {
        if (!res.ok) throw new Error("status failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        setWebhookStatus(d as TelegramWebhookStatus);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [status, access.technical, refreshKey]);

  /** The webhook URL the "Set webhook" button sends: an unsaved
   *  edit first, then the stored setting, then the server default
   *  (NEXTAUTH_URL + /api/telegram/webhook). */
  const webhookUrlValue = (): string => {
    const edit = edits["TECHNICAL:telegram_webhook_url"];
    if (typeof edit === "string" && edit) return edit;
    const row = [...basic, ...technical].find(
      (r) => r.key === "telegram_webhook_url",
    );
    const stored = typeof row?.value === "string" ? row.value : "";
    if (stored) return stored;
    return webhookStatus?.default_url ?? "";
  };

  const fail = () => toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

  const valueOf = (row: SettingRow): string | number | boolean => {
    const edit = edits[`${row.segment}:${row.key}`];
    if (edit !== undefined) return edit;
    // Secrets come back decrypted from the API (Super Admin only),
    // so a set value shows as dots in its password input, never
    // blank. An unset secret comes back "" and shows the "not set
    // yet" placeholder instead.
    return row.value ?? "";
  };

  const displayOf = (row: SettingRow): string => {
    const v = valueOf(row);
    if (typeof v === "boolean") return v ? "true" : "false";
    return String(v);
  };

  /** Live "১২/৪০" counter for a text field, from the central map.
   *  Number fields, selects, toggles and colour pickers have no
   *  counter; only text inputs and textareas show one. */
  const counter = (key: string, text: string) => {
    const limit = settingLimit(key);
    if (limit === null) return null;
    return (
      <span className="text-[12px] text-muted text-right">
        {num(text.length, lang)}/{num(limit, lang)}
      </span>
    );
  };

  const maxLengthOf = (key: string): number | undefined => {
    const limit = settingLimit(key);
    return limit === null ? undefined : limit;
  };

  const saveSection = (section: SettingsSection) => {
    const rows = [...basic, ...technical].filter((row) =>
      section.keys.includes(row.key),
    );
    const changed = rows.filter((row) => {
      const edit = edits[`${row.segment}:${row.key}`];
      if (edit === undefined) return false;
      if (row.isSecret && (edit === "" || edit === null)) return false;
      return edit !== row.value;
    });
    if (changed.length === 0) {
      toast.info(x("কিছু বদলায়নি।", "Nothing changed."));
      return;
    }
    setSaving(true);
    const run = async (): Promise<boolean> => {
      for (const row of changed) {
        const edit = edits[`${row.segment}:${row.key}`];
        const res = await fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ segment: row.segment, key: row.key, value: edit }),
        });
        // Window expired: nothing was written yet (the check runs
        // before the write), so ask for a code and retry the save.
        if (await responseNeedsTotp(res)) return false;
        if (!res.ok) throw new Error("save failed");
      }
      return true;
    };
    run()
      .then((done) => {
        if (!done) {
          setTotpRetry(() => () => saveSection(section));
          return;
        }
        toast.success(x("সংরক্ষিত", "Saved"));
        setRefreshKey((k) => k + 1);
      })
      .catch(fail)
      .finally(() => setSaving(false));
  };

  const purge = () => {
    setPurging(true);
    fetch("/api/admin/settings/purge", { method: "POST" })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => purge());
          return;
        }
        if (!res.ok) throw new Error("purge failed");
        toast.success(x("ক্যাশ পরিষ্কার হয়েছে", "Cache purged"));
      })
      .catch(fail)
      .finally(() => setPurging(false));
  };

  const testStorage = () => {
    setTestingStorage(true);
    setStorageTest(null);
    fetch("/api/admin/settings/storage-test", { method: "POST" })
      .then(async (res) => {
        const d = (await res.json()) as { ok?: boolean; message?: string };
        if (!res.ok) throw new Error("test failed");
        setStorageTest(
          d.message ?? (d.ok ? x("সংযোগ ঠিক আছে", "Connection OK") : x("সংযোগ হয়নি", "Connection failed")),
        );
      })
      .catch(() => setStorageTest(x("পরীক্ষা হয়নি। আবার চেষ্টা করুন।", "Test failed. Try again.")))
      .finally(() => setTestingStorage(false));
  };

  const testTelegram = () => {
    setTestingTelegram(true);
    setTelegramTest(null);
    fetch("/api/admin/settings/telegram-test", { method: "POST" })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "test failed");
        setTelegramTest(x("টেস্ট মেসেজ পাঠানো হয়েছে", "Test message sent"));
        toast.success(x("টেস্ট মেসেজ পাঠানো হয়েছে", "Test message sent"));
      })
      .catch((e: unknown) => {
        const msg =
          e instanceof Error ? e.message : x("টেস্ট হয়নি। আবার চেষ্টা করুন।", "Test failed. Try again.");
        setTelegramTest(msg);
        toast.error(msg);
      })
      .finally(() => setTestingTelegram(false));
  };

  const setWebhook = () => {
    setSettingWebhook(true);
    setWebhookSet(null);
    fetch("/api/admin/settings/telegram-set-webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: webhookUrlValue() }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => setWebhook());
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "set failed");
        setWebhookSet(x("ওয়েবহুক সেট হয়েছে", "Webhook set"));
        toast.success(x("ওয়েবহুক সেট হয়েছে", "Webhook set"));
        loadWebhookStatus();
        setRefreshKey((k) => k + 1);
      })
      .catch((e: unknown) => {
        const msg =
          e instanceof Error ? e.message : x("ওয়েবহুক সেট হয়নি। আবার চেষ্টা করুন।", "Webhook was not set. Try again.");
        setWebhookSet(msg);
        toast.error(msg);
      })
      .finally(() => setSettingWebhook(false));
  };

  const uploadAsset = (row: SettingRow, file: File) => {
    setUploadingKey(row.key);
    const form = new FormData();
    form.append("file", file);
    form.append("key", row.key);
    fetch("/api/admin/settings/asset", { method: "POST", body: form })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => uploadAsset(row, file));
          return;
        }
        const d = (await res.json()) as { url?: string; error?: string };
        if (!res.ok) throw new Error(d.error ?? "upload failed");
        setEdits((prev) => ({ ...prev, [`${row.segment}:${row.key}`]: d.url ?? "" }));
        toast.success(x("আপলোড হয়েছে", "Uploaded"));
      })
      .catch(() =>
        toast.error(x("আপলোড হয়নি। স্টোরেজ সেটিংস দেখুন।", "Upload failed. Check storage settings.")),
      )
      .finally(() => setUploadingKey(null));
  };

  const scrollToSection = (id: string) => {
    document.getElementById(`settings-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const renderField = (row: SettingRow) => {
    const id = `${row.segment}:${row.key}`;
    const v = valueOf(row);
    if (row.key === "donation_payment_methods") {
      return (
        <div key={row.key}>
          <DonationMethodsEditor
            value={String(v)}
            onChange={(json) =>
              setEdits((prev) => ({ ...prev, [id]: json }))
            }
          />
        </div>
      );
    }
    if (row.key === "donation_payment_bn" || row.key === "donation_payment_en") {
      return (
        <div key={row.key} className="grid gap-1">
          <span className="text-[13px] font-medium">
            {fieldLabel(row.key, x)}
          </span>
          <RichTextEditor
            initialContent={richTextFromStored(String(v))}
            onChange={(doc) =>
              setEdits((prev) => ({ ...prev, [id]: JSON.stringify(doc) }))
            }
          />
          <span className="text-[12px] text-muted">
            {x(
              "সাপোর্ট পাতায় এই লেখাটিই দেখাবে।",
              "This text is what the support page shows.",
            )}
          </span>
        </div>
      );
    }
    // Webhook URL: while the stored setting is empty, prefill with
    // the server default (NEXTAUTH_URL + /api/telegram/webhook) so
    // the admin can press "Set webhook" without typing anything.
    // The prefill is display-only: nothing is saved until the admin
    // edits the field or presses "Set webhook".
    if (row.key === "telegram_webhook_url") {
      const shown = webhookUrlValue();
      return (
        <label key={row.key} className="grid gap-1">
          <span className="text-[13px] font-medium">
            {fieldLabel(row.key, x)}
          </span>
          <input
            value={shown}
            maxLength={maxLengthOf(row.key)}
            onChange={(e) =>
              setEdits((prev) => ({ ...prev, [id]: e.target.value }))
            }
            placeholder="https://…/api/telegram/webhook"
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          {counter(row.key, shown)}
        </label>
      );
    }
    if (typeof row.value === "boolean" || row.key === "phone_verification_required" || row.key === "telegram_channel_enabled") {
      return (
        <div key={row.key} className="flex items-center justify-between gap-3 py-1">
          <span className="text-[14px] font-medium">{fieldLabel(row.key, x)}</span>
          <Switch
            on={Boolean(v)}
            onChange={(val) => setEdits((prev) => ({ ...prev, [id]: val }))}
          />
        </div>
      );
    }
    if (row.key === "storage_provider") {
      return (
        <label key={row.key} className="grid gap-1">
          <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
          <select
            value={String(v)}
            onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          >
            <option value="r2">Cloudflare R2</option>
            <option value="neon">Neon Object Storage</option>
          </select>
        </label>
      );
    }
    if (COLOR_KEYS.has(row.key)) {
      return (
        <label key={row.key} className="grid gap-1">
          <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
          <span className="flex gap-2 items-center">
            <input
              type="color"
              value={typeof v === "string" && v.startsWith("#") ? v : "#1F5A44"}
              onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
              className="w-11 h-11 rounded-lg border border-line bg-surface cursor-pointer"
            />
            <input
              value={String(v)}
              maxLength={maxLengthOf(row.key)}
              onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
              className="flex-1 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </span>
        </label>
      );
    }
    if (TEXTAREA_KEYS.has(row.key)) {
      return (
        <label key={row.key} className="grid gap-1">
          <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
          <textarea
            value={String(v)}
            maxLength={maxLengthOf(row.key)}
            onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
            rows={2}
            className="w-full px-3 py-2 rounded-lg bg-surface border border-line outline-none text-[14px] focus:border-accent"
          />
          {counter(row.key, String(v))}
        </label>
      );
    }
    if (row.key === "logo_url" || row.key === "favicon_url") {
      return (
        <div key={row.key} className="grid gap-1">
          <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
          <span className="flex gap-2 items-center flex-wrap">
            <input
              value={String(v)}
              maxLength={maxLengthOf(row.key)}
              onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
              placeholder="https://…"
              className="flex-1 min-w-40 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
            <label className="h-11 px-3 rounded-lg bg-surface2 border border-line grid place-items-center text-[14px] cursor-pointer">
              {uploadingKey === row.key
                ? x("আপলোড হচ্ছে…", "Uploading…")
                : x("ছবি আপলোড", "Upload image")}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadAsset(row, f);
                  e.target.value = "";
                }}
              />
            </label>
          </span>
          {counter(row.key, String(v))}
          {typeof v === "string" && v && (
            <span className="text-[12px] text-muted break-all">{v}</span>
          )}
        </div>
      );
    }
    // Secret fields (SMTP password, storage secret key, Telegram
    // token…): password-type input so a set value renders as dots,
    // never blank, with an eye button to reveal the real value.
    // An unset secret shows an empty input with a "not set yet"
    // placeholder. Only changed values are sent on save.
    const secret = row.isSecret;
    const shown = showSecrets[row.key] ?? false;
    const secretValue = displayOf(row);
    return (
      <label key={row.key} className="grid gap-1">
        <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
        <span className="flex gap-2 items-center">
          <input
            value={secretValue}
            type={
              secret
                ? shown
                  ? "text"
                  : "password"
                : typeof row.value === "number"
                  ? "number"
                  : "text"
            }
            maxLength={typeof row.value === "number" ? undefined : maxLengthOf(row.key)}
            autoComplete="off"
            placeholder={
              secret && !secretValue
                ? x("এখনো সেট করা হয়নি", "Not set yet")
                : undefined
            }
            onChange={(e) => {
              const raw = e.target.value;
              const parsed =
                typeof row.value === "number"
                  ? raw === ""
                    ? 0
                    : Number(raw)
                  : raw;
              setEdits((prev) => ({ ...prev, [id]: parsed }));
            }}
            className="flex-1 min-w-0 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          {secret && (
            <button
              type="button"
              aria-label={
                shown ? x("লুকান", "Hide value") : x("দেখুন", "Show value")
              }
              onClick={() =>
                setShowSecrets((prev) => ({ ...prev, [row.key]: !shown }))
              }
              className="w-11 h-11 shrink-0 grid place-items-center rounded-lg border border-line bg-surface hover:bg-surface2 cursor-pointer"
            >
              <Icon n={shown ? "EyeOff" : "Eye"} s={18} />
            </button>
          )}
        </span>
        {typeof row.value !== "number" && counter(row.key, secretValue)}
      </label>
    );
  };

  if (status === "loading" || (loading && !forbidden)) {
    return <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>;
  }
  if (forbidden) {
    return (
      <Card className="text-center py-12 grid gap-2 justify-items-center">
        <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
          <Icon n="Lock" s={24} />
        </span>
        <div className="font-serif font-bold text-[17px]">
          {x("প্রবেশাধিকার নেই", "No access")}
        </div>
        <p className="text-[14px] text-muted">
          {x(
            "সাইট সেটিংস শুধু Super Admin, অথবা অনুমতি পাওয়া রোল বদলাতে পারে।",
            "Site Settings is for the Super Admin, or a role granted access.",
          )}
        </p>
      </Card>
    );
  }

  const allRows = [...basic, ...technical];
  const rowsByKey = new Map(allRows.map((row) => [row.key, row]));
  // Only sections the caller has access to (their rows came back
  // from the API). A basic-only grant hides every technical card.
  const visibleSections = SECTIONS.filter((section) =>
    section.keys.some((key) => rowsByKey.has(key)),
  );

  return (
    <div>
      <AdminTitle
        title={x("সাইট সেটিংস", "Site Settings")}
        sub={x("সাইটের সব লেখা, রং ও টেকনিক্যাল সেটিংস", "All site copy, colours and technical settings")}
        actions={
          <Btn
            v="secondary"
            size="sm"
            icon="RotateCcw"
            st={purging ? "disabled" : "default"}
            onClick={purge}
          >
            {purging ? x("পরিষ্কার হচ্ছে…", "Purging…") : x("ক্যাশ পরিষ্কার করুন", "Purge cache")}
          </Btn>
        }
      />

      {/* Sticky section index: chips smooth-scroll to each card. */}
      <div className="sticky top-0 z-20 mb-4 rounded-lg bg-surface border border-line p-2 flex gap-2 flex-wrap">
        {visibleSections.map((section) => (
          <button
            key={section.id}
            type="button"
            onClick={() => scrollToSection(section.id)}
            className="h-9 px-3 rounded-full border border-line bg-surface2 text-[13px] font-medium hover:border-accent cursor-pointer"
          >
            {x(section.titleBn, section.titleEn)}
          </button>
        ))}
      </div>

      <Banner t="info" icon="Info">
        {x(
          "গোপন তথ্য (টোকেন, কী, পাসওয়ার্ড) এনক্রিপ্ট করে সংরক্ষণ করা হয়। খালি রাখলে আগের মানটাই থাকবে।",
          "Secrets (tokens, keys, passwords) are stored encrypted. Leave empty to keep the stored value.",
        )}
      </Banner>

      {/* Masonry columns: each card keeps its natural height and
          packs tightly, so a short card never stretches to match a
          long neighbour. Stacked single column on mobile. */}
      <div className="columns-1 lg:columns-2 gap-4 mt-4">
        {visibleSections.map((section) => (
          <div
            key={section.id}
            id={`settings-${section.id}`}
            className="scroll-mt-24 break-inside-avoid mb-4"
          >
            <Card className="grid gap-3 content-start">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <span className="grid gap-0.5">
                  <b>{x(section.titleBn, section.titleEn)}</b>
                  <span className="text-[12.5px] text-muted">
                    {x(section.descBn, section.descEn)}
                  </span>
                </span>
                <Btn size="sm" st={saving ? "disabled" : "default"} onClick={() => saveSection(section)}>
                  {x("সংরক্ষণ", "Save")}
                </Btn>
              </div>
              {section.id === "storage" && (
                <div className="flex items-center gap-3 flex-wrap">
                  <Btn
                    v="secondary"
                    size="sm"
                    icon="Wifi"
                    st={testingStorage ? "disabled" : "default"}
                    onClick={testStorage}
                  >
                    {testingStorage
                      ? x("পরীক্ষা চলছে…", "Testing…")
                      : x("স্টোরেজ সংযোগ পরীক্ষা করুন", "Test storage connection")}
                  </Btn>
                  {storageTest && (
                    <span className="text-[13px] text-muted break-words">{storageTest}</span>
                  )}
                </div>
              )}
              {section.id === "telegram" && (
                <div className="grid gap-1.5">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Send"
                      st={testingTelegram ? "disabled" : "default"}
                      onClick={testTelegram}
                    >
                      {testingTelegram
                        ? x("পাঠানো হচ্ছে…", "Sending…")
                        : x("টেস্ট মেসেজ পাঠান", "Send test message")}
                    </Btn>
                    {telegramTest && (
                      <span className="text-[13px] text-muted break-words">{telegramTest}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-muted">
                    {x(
                      "অনুমোদন / প্রত্যাখ্যান বাটনসহ একটি টেস্ট মেসেজ যাবে। বাটন চাপলে কোনো বিজ্ঞাপন বদলাবে না।",
                      "Sends a test message with Approve / Decline buttons. Tapping them changes no listing.",
                    )}
                  </p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Link2"
                      st={settingWebhook ? "disabled" : "default"}
                      onClick={setWebhook}
                    >
                      {settingWebhook
                        ? x("সেট হচ্ছে…", "Setting…")
                        : x("ওয়েবহুক সেট করুন", "Set webhook")}
                    </Btn>
                    {webhookSet && (
                      <span className="text-[13px] text-muted break-words">{webhookSet}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-muted">
                    {webhookStatus === null
                      ? x("ওয়েবহুক অবস্থা লোড হচ্ছে…", "Loading webhook status…")
                      : webhookStatus.url
                        ? x(
                            `ওয়েবহুক চালু আছে: ${webhookStatus.url}`,
                            `Webhook is set: ${webhookStatus.url}`,
                          )
                        : x("ওয়েবহুক এখনো সেট করা হয়নি।", "Webhook is not set yet.")}
                  </p>
                  {webhookStatus !== null &&
                    webhookStatus.pending_update_count !== null &&
                    webhookStatus.pending_update_count > 0 && (
                      <p className="text-[12px] text-muted">
                        {x(
                          `অপেক্ষমাণ আপডেট: ${webhookStatus.pending_update_count}টি`,
                          `Pending updates: ${webhookStatus.pending_update_count}`,
                        )}
                      </p>
                    )}
                  {webhookStatus?.last_error_message && (
                    <p className="text-[12px] text-muted break-words">
                      {x(
                        `শেষ ত্রুটি: ${webhookStatus.last_error_message}`,
                        `Last error: ${webhookStatus.last_error_message}`,
                      )}
                    </p>
                  )}
                </div>
              )}
              {section.keys.map((key) => {
                const row = rowsByKey.get(key);
                return row ? renderField(row) : null;
              })}
            </Card>
          </div>
        ))}
      </div>

      {totpRetry && (
        <TotpConfirmModal
          title={x(
            "সেভ করার আগে যাচাই করুন",
            "Verify before saving",
          )}
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}
    </div>
  );
}
