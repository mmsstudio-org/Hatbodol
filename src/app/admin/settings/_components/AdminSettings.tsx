// HatBodol — site settings page. Super Admin only (the API
// enforces 403 for everyone else; this page shows the same gate).
// Ten section cards in a two-column grid on desktop, stacked on
// mobile, with a sticky section index on top that smooth-scrolls
// to each card. Save is per section. Secrets show masked and stay
// unchanged when left empty. Logo / favicon upload replaces the
// old file. Purge Cache clears the 7-day settings cache. Character
// limits come from the central map in src/lib/field-limits.ts and
// show as a live counter under each input.

"use client";

import { toast } from "react-toastify";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { num, useLang, useT2 } from "@/lib/i18n";
import { settingLimit } from "@/lib/field-limits";
import { Banner, Btn, Icon } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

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
  monthly_cost_bdt: ["মাসিক খরচ (৳)", "Monthly cost (৳)"],
  support_note_bn: ["সাপোর্ট নোট (বাংলা)", "Support note (Bangla)"],
  support_note_en: ["সাপোর্ট নোট (English)", "Support note (English)"],
  donation_payment_bn: ["অনুদানের নির্দেশনা (বাংলা)", "Donation payment instructions (Bangla)"],
  donation_payment_en: ["অনুদানের নির্দেশনা (English)", "Donation payment instructions (English)"],
  bkash_number: ["বিকাশ নম্বর", "bKash number"],
  bkash_account_name: ["বিকাশ অ্যাকাউন্টের নাম", "bKash account name"],
  nagad_number: ["নগদ নম্বর", "Nagad number"],
  nagad_account_name: ["নগদ অ্যাকাউন্টের নাম", "Nagad account name"],
  telegram_bot_token: ["টেলিগ্রাম বট টোকেন", "Telegram bot token"],
  telegram_chat_id: ["টেলিগ্রাম চ্যাট আইডি", "Telegram chat ID"],
  telegram_channel_id: ["টেলিগ্রাম চ্যানেল আইডি", "Telegram channel ID"],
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
// holds the bKash + Nagad numbers, the payment instructions text,
// the monthly cost setting and the support notes.
const SECTIONS: SettingsSection[] = [
  {
    id: "identity",
    titleBn: "সাইট পরিচয়",
    titleEn: "Site identity",
    keys: ["site_title_bn", "site_title_en", "tagline_bn", "tagline_en"],
  },
  {
    id: "homepage",
    titleBn: "হোমপেজ",
    titleEn: "Homepage",
    keys: ["hero_headline_bn", "hero_headline_en"],
  },
  {
    id: "colours",
    titleBn: "রং",
    titleEn: "Colours",
    keys: ["colour_accent", "colour_bg"],
  },
  {
    id: "logo",
    titleBn: "লোগো / ফেভিকন",
    titleEn: "Logo / Favicon",
    keys: ["logo_url", "favicon_url"],
  },
  {
    id: "donations",
    titleBn: "ডোনেশন",
    titleEn: "Donations",
    keys: [
      "bkash_number",
      "bkash_account_name",
      "nagad_number",
      "nagad_account_name",
      "donation_payment_bn",
      "donation_payment_en",
      "monthly_cost_bdt",
      "support_note_bn",
      "support_note_en",
    ],
  },
  {
    id: "telegram",
    titleBn: "টেলিগ্রাম",
    titleEn: "Telegram",
    keys: [
      "telegram_bot_token",
      "telegram_chat_id",
      "telegram_channel_id",
      "telegram_webhook_secret",
    ],
  },
  {
    id: "smtp",
    titleBn: "SMTP",
    titleEn: "SMTP",
    keys: ["smtp_host", "smtp_port", "smtp_user", "smtp_password", "smtp_from"],
  },
  {
    id: "storage",
    titleBn: "স্টোরেজ",
    titleEn: "Storage",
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
    keys: ["phone_verification_required"],
  },
  {
    id: "twofa",
    titleBn: "দুই ধাপের যাচাইকরণ",
    titleEn: "Two-step verification",
    keys: ["two_factor_for_users", "two_factor_users_required"],
  },
];

const TEXTAREA_KEYS = new Set(["tagline_bn", "tagline_en", "support_note_bn", "support_note_en", "donation_payment_bn", "donation_payment_en"]);
const COLOR_KEYS = new Set(["colour_accent", "colour_bg"]);

function fieldLabel(key: string, x: (bn: string, en: string) => string) {
  const l = LABELS[key];
  return l ? x(l[0], l[1]) : key;
}

export default function AdminSettings() {
  const x = useT2();
  const lang = useLang();
  const { data: session, status } = useSession();
  const isSuperAdmin =
    (session?.user as { role?: string } | undefined)?.role === "SUPER_ADMIN";
  const [basic, setBasic] = useState<SettingRow[]>([]);
  const [technical, setTechnical] = useState<SettingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [edits, setEdits] = useState<Record<string, string | number | boolean>>({});
  const [saving, setSaving] = useState(false);
  const [purging, setPurging] = useState(false);
  const [testingStorage, setTestingStorage] = useState(false);
  const [storageTest, setStorageTest] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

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
        const data = d as { basic: SettingRow[]; technical: SettingRow[] };
        setBasic(data.basic);
        setTechnical(data.technical);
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

  const fail = () => toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

  const valueOf = (row: SettingRow): string | number | boolean => {
    const edit = edits[`${row.segment}:${row.key}`];
    if (edit !== undefined) return edit;
    if (row.isSecret) return "";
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
    const run = async () => {
      for (const row of changed) {
        const edit = edits[`${row.segment}:${row.key}`];
        const res = await fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ segment: row.segment, key: row.key, value: edit }),
        });
        if (!res.ok) throw new Error("save failed");
      }
    };
    run()
      .then(() => {
        toast.success(x("সংরক্ষিত", "Saved"));
        setRefreshKey((k) => k + 1);
      })
      .catch(fail)
      .finally(() => setSaving(false));
  };

  const purge = () => {
    setPurging(true);
    fetch("/api/admin/settings/purge", { method: "POST" })
      .then((res) => {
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

  const uploadAsset = (row: SettingRow, file: File) => {
    setUploadingKey(row.key);
    const form = new FormData();
    form.append("file", file);
    form.append("key", row.key);
    fetch("/api/admin/settings/asset", { method: "POST", body: form })
      .then(async (res) => {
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
    if (typeof row.value === "boolean" || row.key === "phone_verification_required") {
      return (
        <label key={row.key} className="flex items-center gap-3 py-2">
          <input
            type="checkbox"
            checked={Boolean(v)}
            onChange={(e) =>
              setEdits((prev) => ({ ...prev, [id]: e.target.checked }))
            }
            className="w-5 h-5 accent-[#1F5A44]"
          />
          <span className="text-[14px] font-medium">{fieldLabel(row.key, x)}</span>
        </label>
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
    return (
      <label key={row.key} className="grid gap-1">
        <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
        <input
          value={displayOf(row)}
          type={typeof row.value === "number" ? "number" : row.isSecret ? "password" : "text"}
          maxLength={typeof row.value === "number" ? undefined : maxLengthOf(row.key)}
          autoComplete="off"
          placeholder={
            row.isSecret
              ? typeof row.value === "string" && row.value
                ? String(row.value)
                : x("খালি রাখলে আগেরটাই থাকবে", "Leave empty to keep the stored value")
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
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
        {typeof row.value !== "number" && counter(row.key, displayOf(row))}
      </label>
    );
  };

  if (status === "loading" || (loading && !forbidden)) {
    return <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>;
  }
  if (forbidden || !isSuperAdmin) {
    return (
      <Card className="text-center py-12 grid gap-2 justify-items-center">
        <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
          <Icon n="Lock" s={24} />
        </span>
        <div className="font-serif font-bold text-[17px]">
          {x("শুধু Super Admin", "Super Admin only")}
        </div>
        <p className="text-[14px] text-muted">
          {x("সাইট সেটিংস শুধু Super Admin বদলাতে পারেন।", "Only a Super Admin can change site settings.")}
        </p>
      </Card>
    );
  }

  const allRows = [...basic, ...technical];
  const rowsByKey = new Map(allRows.map((row) => [row.key, row]));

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
        {SECTIONS.map((section) => (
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

      <div className="grid gap-4 lg:grid-cols-2 mt-4">
        {SECTIONS.map((section) => (
          <div key={section.id} id={`settings-${section.id}`} className="scroll-mt-24">
            <Card className="grid gap-3 content-start h-full">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <b>{x(section.titleBn, section.titleEn)}</b>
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
              {section.keys.map((key) => {
                const row = rowsByKey.get(key);
                return row ? renderField(row) : null;
              })}
            </Card>
          </div>
        ))}
      </div>

      
    </div>
  );
}
