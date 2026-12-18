"use client";

// HatBadal — admin settings state, loading and actions (save per
// section, purge, telegram/payment/SMS tests, webhook, uploads,
// scrollspy). Split out of AdminSettings.tsx; behaviour unchanged.

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "react-toastify";
import { validateTelegramSetting } from "@/lib/telegram-validation";
import { scrollToId } from "@/lib/scroll";
import { num, useLang, useT2 } from "@/lib/i18n";
import { settingLimit } from "@/lib/field-limits";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import {
  fieldLabel,
  type SettingRow,
  type SettingsSection,
} from "./settings-labels";
import type { TelegramWebhookStatus } from "./settings-helpers";
import type { SettingsPageId } from "@/lib/settings-pages";
import { SECTIONS } from "./settings-sections";

interface SettingsCache {
  basic: SettingRow[];
  technical: SettingRow[];
  access: { basic: boolean; technical: boolean };
}
// Last loaded settings, kept across the three settings pages so
// switching Site Info / Texts / Technical is a client-side tab
// change with the content already there, not a fresh full load.
// The fetch below still runs and replaces it with fresh rows.
let settingsCache: SettingsCache | null = null;

export function useAdminSettings(page: SettingsPageId) {
  const x = useT2();
  const lang = useLang();
  const { data: session, status } = useSession();
  const [basic, setBasic] = useState<SettingRow[]>(settingsCache?.basic ?? []);
  const [technical, setTechnical] = useState<SettingRow[]>(
    settingsCache?.technical ?? [],
  );
  // Which segments the caller may see/save (from the API). A plain
  // Admin has neither and gets the forbidden card.
  const [access, setAccess] = useState(
    settingsCache?.access ?? { basic: false, technical: false },
  );
  // Set when a save answers needTwoFactor: the TOTP modal opens,
  // and a correct code retries the exact same action.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [loading, setLoading] = useState(!settingsCache);
  const [forbidden, setForbidden] = useState(false);
  const [edits, setEdits] = useState<Record<string, string | number | boolean>>({});
  const [saving, setSaving] = useState(false);
  const [purging, setPurging] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [testingPayment, setTestingPayment] = useState(false);
  const [paymentTest, setPaymentTest] = useState<string | null>(null);
  const [smsTestPhone, setSmsTestPhone] = useState("");
  const [smtpTestEmail, setSmtpTestEmail] = useState("");
  const [smtpTestTemplate, setSmtpTestTemplate] = useState("");
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpTest, setSmtpTest] = useState<string | null>(null);
  const [testingSms, setTestingSms] = useState(false);
  const [smsTest, setSmsTest] = useState<string | null>(null);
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
  const [activeSection, setActiveSection] = useState<string | null>(null);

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
        settingsCache = {
          basic: data.basic,
          technical: data.technical,
          access: data.access ?? settingsCache?.access ?? { basic: false, technical: false },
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
    if (status !== "authenticated" || !access.technical || page !== "technical")
      return;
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
  }, [status, access.technical, page, refreshKey]);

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

  // Cross-field time warning: the sold-revert window must stay
  // below the sold-image cleanup days, otherwise a reverted
  // listing may reopen after its photos were deleted. 0 revert
  // days means no limit, which always conflicts.
  const soldTimeConflict = (): boolean => {
    const revertRow = technical.find(
      (r) => r.key === "sold_revert_window_days",
    );
    const cleanupRow = technical.find(
      (r) => r.key === "cleanup_sold_image_days",
    );
    if (!revertRow || !cleanupRow) return false;
    const revertDays = Number(valueOf(revertRow));
    const cleanupDays = Number(valueOf(cleanupRow));
    if (!Number.isFinite(revertDays) || !Number.isFinite(cleanupDays)) {
      return false;
    }
    return revertDays === 0 || revertDays >= cleanupDays;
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
      <span className="text-[12px] text-muted tabular-nums shrink-0">
        {num(text.length, lang)}/{num(limit, lang)}
      </span>
    );
  };

  /** Field label with its character counter on the same line, so
   *  the counter stays attached to the label it belongs to. */
  const labelWithCounter = (row: SettingRow, text: string) => (
    <span className="flex items-baseline justify-between gap-2">
      <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
      {counter(row.key, text)}
    </span>
  );

  const maxLengthOf = (key: string): number | undefined => {
    const limit = settingLimit(key);
    return limit === null ? undefined : limit;
  };

  const saveSection = (section: SettingsSection) => {
    const rows = [...basic, ...technical].filter((row) =>
      section.keys.includes(row.key),
    );
    saveRows(rows, () => saveSection(section));
  };

  /** Floating save: every changed row on this page, all sections. */
  const savePage = () => {
    const pageKeys = new Set(
      SECTIONS.filter((section) => section.page === page).flatMap(
        (section) => section.keys,
      ),
    );
    const seen = new Set<string>();
    const rows = [...basic, ...technical].filter((row) => {
      if (!pageKeys.has(row.key)) return false;
      const id = `${row.segment}:${row.key}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    saveRows(rows, () => savePage());
  };

  const saveRows = (rows: SettingRow[], retry: () => void) => {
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
    // Frontend validation for Telegram fields: refuse to save an
    // invalid token / chat id / webhook URL and point at the field.
    const invalid = changed
      .map((row) => ({
        row,
        msg: validateTelegramSetting(row.key, edits[`${row.segment}:${row.key}`]),
      }))
      .find((entry) => entry.msg !== null);
    if (invalid && invalid.msg) {
      toast.error(x(invalid.msg.bn, invalid.msg.en));
      const el = document.getElementById(`field-${invalid.row.segment}:${invalid.row.key}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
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
          setTotpRetry(() => retry);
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

  const testPayment = () => {
    setTestingPayment(true);
    setPaymentTest(null);
    fetch("/api/admin/settings/payment-verify-test", { method: "POST" })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          reason?: string;
          message?: string | null;
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "test failed");
        const detail = [d?.reason, d?.message].filter(Boolean).join(": ");
        setPaymentTest(
          d?.ok
            ? x("টেস্ট সফল হয়েছে।", "Test succeeded.")
            : x(
                `সার্ভিসে পৌঁছানো গেছে, উত্তর: ${detail}`,
                `Service reached, response: ${detail}`,
              ),
        );
      })
      .catch((e: unknown) => {
        const msg =
          e instanceof Error
            ? e.message
            : x("টেস্ট হয়নি। সেটিংস যাচাই করুন।", "Test failed. Check the settings.");
        setPaymentTest(msg);
        toast.error(msg);
      })
      .finally(() => setTestingPayment(false));
  };

  const testSms = () => {
    setTestingSms(true);
    setSmsTest(null);
    fetch("/api/admin/settings/sms-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: smsTestPhone }),
    })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          reason?: string;
          message?: string | null;
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "test failed");
        if (!d?.ok) {
          throw new Error(
            [d?.reason, d?.message].filter(Boolean).join(": ") ||
              x("টেস্ট SMS পাঠানো যায়নি।", "Test SMS could not be sent."),
          );
        }
        setSmsTest(x("টেস্ট SMS পাঠানো হয়েছে।", "Test SMS sent."));
        toast.success(x("টেস্ট SMS পাঠানো হয়েছে।", "Test SMS sent."));
      })
      .catch((e: unknown) => {
        const msg =
          e instanceof Error
            ? e.message
            : x("টেস্ট হয়নি। সেটিংস যাচাই করুন।", "Test failed. Check the settings.");
        setSmsTest(msg);
        toast.error(msg);
      })
      .finally(() => setTestingSms(false));
  };

  const testSmtp = () => {
    setTestingSmtp(true);
    setSmtpTest(null);
    fetch("/api/admin/settings/smtp-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: smtpTestEmail.trim() || session?.user?.email || "",
        template: smtpTestTemplate || undefined,
      }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => testSmtp());
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          to?: string;
          detail?: string;
          error?: string;
        } | null;
        if (!res.ok || !d?.ok) {
          throw new Error(
            d?.error ??
              x("টেস্ট ইমেইল পাঠানো যায়নি।", "Test email could not be sent."),
          );
        }
        const msg = x(
          `টেস্ট ইমেইল পাঠানো হয়েছে: ${d.to ?? ""}`,
          `Test email sent to ${d.to ?? ""}`,
        );
        setSmtpTest(d.detail ? `${msg} (${d.detail})` : msg);
        toast.success(msg);
      })
      .catch((e: unknown) => {
        const msg =
          e instanceof Error
            ? e.message
            : x("টেস্ট হয়নি। সেটিংস যাচাই করুন।", "Test failed. Check the settings.");
        setSmtpTest(msg);
        toast.error(msg);
      })
      .finally(() => setTestingSmtp(false));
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

  // Arriving from the global admin search with #settings-<id>:
  // scroll once the sections have rendered.
  useEffect(() => {
    if (loading) return;
    const hash = window.location.hash.replace("#", "");
    if (hash.startsWith("settings-")) {
      const t = window.setTimeout(() => scrollToId(hash), 150);
      return () => window.clearTimeout(t);
    }
  }, [loading]);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    scrollToId(`settings-${id}`);
  };

  // Scrollspy for the sticky section pills: the section nearest the
  // top of the viewport (under the sticky header + pill bar) is the
  // active pill. Re-observes when the visible sections change.
  useEffect(() => {
    if (loading) return;
    const els = Array.from(
      document.querySelectorAll<HTMLElement>('[id^="settings-"]'),
    );
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id.replace("settings-", ""));
          }
        }
      },
      { rootMargin: "-180px 0px -65% 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [loading, basic, technical]);

  // Unsaved edits scoped to THIS page's cards: an edit counts
  // only when it differs from the stored value (an emptied secret
  // means "keep stored", never dirty). Drives the tab-switch
  // warning, the beforeunload guard and the per-card dot.
  const rowsByKey = new Map(
    [...basic, ...technical].map((row) => [row.key, row]),
  );
  const dirtySectionIds = new Set(
    SECTIONS.filter((section) => section.page === page)
      .filter((section) =>
        section.keys.some((key) => {
          const row = rowsByKey.get(key);
          if (!row) return false;
          const edit = edits[`${row.segment}:${row.key}`];
          if (edit === undefined) return false;
          if (row.isSecret && (edit === "" || edit === null)) return false;
          return edit !== row.value;
        }),
      )
      .map((section) => section.id),
  );
  const isDirty = dirtySectionIds.size > 0;

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  return {
    x, lang, status, basic, technical, access, totpRetry, setTotpRetry,
    isDirty, dirtySectionIds,
    loading, forbidden, setEdits, saving, purging, purge,
    testingTelegram, testTelegram, testingPayment, testPayment,
    paymentTest, smsTestPhone, setSmsTestPhone, testingSms, testSms,
    smsTest, smtpTestEmail, setSmtpTestEmail, smtpTestTemplate, setSmtpTestTemplate, testingSmtp, testSmtp,
    smtpTest, telegramTest, webhookStatus, settingWebhook, setWebhook,
    webhookSet, uploadingKey, uploadAsset, showSecrets, setShowSecrets,
    activeSection, scrollToSection, valueOf, displayOf, labelWithCounter,
    maxLengthOf, saveSection, savePage, soldTimeConflict, webhookUrlValue,
  };
}
