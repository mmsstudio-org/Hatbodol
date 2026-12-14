// HatBodol — settings sections inside the profile page.
// Settings merged into Profile (13 Dec 2026): /settings redirects to
// /profile#settings and these cards render under that heading.
// Every control here is real: notification toggles persist through
// PATCH /api/profile, the area picker preselects the saved area and
// never auto-overwrites it, phone and OTP go through the existing
// profile phone APIs with localized errors, and account deletion
// calls DELETE /api/profile behind a confirm dialog.

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { logoutToHome } from "@/lib/logout";
import { num, useLang, useSetLang, useT2 } from "@/lib/i18n";
import { isModuleOn, useModulesState } from "@/lib/modules-client";
import { setAnalyticsUserProperties, trackEvent } from "@/lib/analytics";
import {
  Badge,
  Btn,
  CascadeLocation,
  Icon,
  Segmented,
  SkeletonAvatarRow,
  SkeletonBlock,
  SkeletonInline,
  Switch,
  ThemeSwitcher,
} from "@/components/ui";
import TotpConfirmModal, { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import type { NotifyPrefs, ProfileResponse } from "./profile-types";

type Status = { ok: boolean; text: string } | null;

function StatusMsg({ msg }: { msg: Status }) {
  if (!msg) return null;
  return (
    <p
      className={`text-[13px] ${msg.ok ? "text-ok" : "text-bad"}`}
      role={msg.ok ? "status" : "alert"}
      aria-live="polite"
    >
      {msg.text}
    </p>
  );
}

const cardClass = "bg-surface border border-line rounded-lg p-4 grid gap-3";

/** Next-allowed date in the UI language; bn-BD gives Bangla digits. */
export function formatNextAllowed(iso: string, lang: string): string {
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

/* ---------- Display name ---------- */

export function DisplayNameCard({
  user,
}: {
  user: ProfileResponse["user"];
}) {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [value, setValue] = useState(user.displayName ?? user.name ?? "");
  const [msg, setMsg] = useState<Status>(null);
  const lockedUntil = user.nameNextAllowedAt;
  const locked = Boolean(lockedUntil);

  const saveMutation = useMutation({
    mutationFn: async (displayName: string | null) => {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        nextAllowedAt?: string;
      } | null;
      if (!res.ok) {
        throw new Error(
          data?.nextAllowedAt
            ? x(
                `নাম আবার বদলানো যাবে ${formatNextAllowed(data.nextAllowedAt, lang)} থেকে।`,
                `You can change your name again from ${formatNextAllowed(data.nextAllowedAt, lang)}.`,
              )
            : (data?.error ??
              x("সংরক্ষণ করা যায়নি।", "Could not save.")),
        );
      }
      return data;
    },
    onSuccess: (_data, displayName) => {
      setMsg({
        ok: true,
        text:
          displayName === null
            ? x("Google নাম ফিরে এসেছে।", "Back to your Google name.")
            : x("নাম সংরক্ষিত হয়েছে।", "Name saved."),
      });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) =>
      setMsg({
        ok: false,
        text:
          e instanceof Error
            ? e.message
            : x("সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", "Could not save. Try again."),
      }),
  });

  const trimmed = value.trim();
  const changed = trimmed !== (user.displayName ?? user.name ?? "");
  return (
    <section
      className={`${cardClass} scroll-mt-24`}
      aria-labelledby="settings-name"
      id="settings-name"
    >
      <h3 id="settings-name-title" className="font-bold">
        {x("প্রদর্শিত নাম", "Display name")}
      </h3>
      <p className="text-[13px] text-muted">
        {user.displayName
          ? x(
              `সব জায়গায় এই নামটাই দেখাবে। Google নাম: ${user.googleName ?? ""}`,
              `This name shows everywhere. Google name: ${user.googleName ?? ""}`,
            )
          : x(
              "Google নামটাই সব জায়গায় দেখাচ্ছে। ভুল থাকলে এখানে ঠিক করে নিন, পরে Google লগইনে এটি বদলাবে না।",
              "Your Google name shows everywhere. Fix it here if it is slightly off; later Google logins will not overwrite it.",
            )}
      </p>
      <div className="flex gap-2">
        <input
          value={value}
          maxLength={60}
          disabled={locked}
          onChange={(e) => setValue(e.target.value)}
          aria-label={x("প্রদর্শিত নাম", "Display name")}
          className={inputClass}
        />
        <Btn
          st={
            locked || !changed || trimmed.length < 2 || saveMutation.isPending
              ? "disabled"
              : "default"
          }
          onClick={() => {
            setMsg(null);
            saveMutation.mutate(trimmed);
          }}
        >
          {saveMutation.isPending
            ? x("সংরক্ষণ হচ্ছে…", "Saving…")
            : x("সংরক্ষণ করুন", "Save")}
        </Btn>
      </div>
      {user.displayName && !locked && (
        <button
          type="button"
          className="text-[13px] text-muted underline w-fit cursor-pointer"
          onClick={() => {
            setMsg(null);
            saveMutation.mutate(null);
          }}
        >
          {x("Google নামে ফিরে যান", "Reset to Google name")}
        </button>
      )}
      {locked && lockedUntil && (
        <p className="text-[13px] text-muted">
          {x(
            `নাম আবার বদলানো যাবে ${formatNextAllowed(lockedUntil, lang)} থেকে।`,
            `You can change your name again from ${formatNextAllowed(lockedUntil, lang)}.`,
          )}
        </p>
      )}
      <StatusMsg msg={msg} />
    </section>
  );
}
const inputClass =
  "flex-1 min-w-0 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:opacity-60";

/* ---------- Language and theme ---------- */

export function AppearanceCard() {
  const x = useT2();
  const lang = useLang();
  const setLang = useSetLang();
  return (
    <section className={cardClass} aria-labelledby="settings-appearance">
      <h3 id="settings-appearance" className="font-bold">
        {x("ভাষা ও থিম", "Language and theme")}
      </h3>
      <div className="grid gap-2">
        <span className="text-[13px] font-semibold text-muted">
          {x("ভাষা", "Language")}
        </span>
        <Segmented
          items={[x("বাংলা", "Bengali"), "English"]}
          active={lang === "bn" ? 0 : 1}
          onChange={(i) => setLang(i === 0 ? "bn" : "en")}
        />
      </div>
      <div className="grid gap-2">
        <span className="text-[13px] font-semibold text-muted">
          {x("থিম", "Theme")}
        </span>
        <ThemeSwitcher full />
      </div>
    </section>
  );
}

/* ---------- Notification preferences ---------- */

export function NotificationPrefsCard({ initial }: { initial: NotifyPrefs }) {
  const x = useT2();
  const queryClient = useQueryClient();
  const [prefs, setPrefs] = useState<NotifyPrefs>(initial);
  const [pendingKey, setPendingKey] = useState<keyof NotifyPrefs | null>(null);
  const [msg, setMsg] = useState<Status>(null);

  const saveMutation = useMutation({
    mutationFn: async ({ next }: { next: NotifyPrefs; prev: NotifyPrefs }) => {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) throw new Error("failed");
      return (await res.json()) as { notify: NotifyPrefs };
    },
    onSuccess: (data) => {
      setPrefs(data.notify);
      setMsg({ ok: true, text: x("পছন্দ সংরক্ষিত হয়েছে।", "Preference saved.") });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (_e, { prev }) => {
      // Revert the optimistic toggle to the last saved values.
      setPrefs(prev);
      setMsg({
        ok: false,
        text: x(
          "সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
          "Could not save. Try again.",
        ),
      });
    },
    onSettled: () => setPendingKey(null),
  });

  const toggle = (key: keyof NotifyPrefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setMsg(null);
    setPendingKey(key);
    saveMutation.mutate({ next, prev: prefs });
  };

  const rows: [keyof NotifyPrefs, string, string][] = [
    [
      "proposal",
      x("প্রস্তাবের পুশ", "Proposal pushes"),
      x("নতুন প্রস্তাব ও প্রস্তাবের সিদ্ধান্ত", "New proposals and proposal decisions"),
    ],
    [
      "reserve",
      x("রিজার্ভ ও বিক্রির পুশ", "Reserve and sale pushes"),
      x("গ্রহণ, রিজার্ভ, স্মরণিকা, মেয়াদ ও বিক্রি", "Accept, reserve, reminders, expiry and sold"),
    ],
    [
      "report",
      x("রিপোর্টের পুশ", "Report pushes"),
      x("আপনার রিপোর্টের ফলাফল", "Outcomes of your reports"),
    ],
  ];

  return (
    <section className={cardClass} aria-labelledby="settings-notifications">
      <h3 id="settings-notifications" className="font-bold">
        {x("নোটিফিকেশনের পছন্দ", "Notification preferences")}
      </h3>
      <p className="text-[13px] text-muted">
        {x(
          "এই সুইচগুলো ফোন/ব্রাউজারের পুশ নিয়ন্ত্রণ করে। অ্যাপের ভিতরের নোটিফিকেশন (ঘণ্টা) সবসময়ই থাকবে, যাতে ইতিহাস হারিয়ে না যায়।",
          "These switches control phone/browser pushes. In-app notifications (the bell) always stay, so your history is never lost.",
        )}
      </p>
      <div>
        {rows.map(([key, label, help]) => (
          <div key={key} className="flex justify-between items-center min-h-12 gap-3 py-1">
            <span className="grid">
              <span className="text-[14px]">{label}</span>
              <span className="text-[12px] text-muted">{help}</span>
            </span>
            <Switch
              on={prefs[key]}
              loading={pendingKey === key}
              st={pendingKey && pendingKey !== key ? "disabled" : "default"}
              ariaLabel={label}
              onChange={(v) => toggle(key, v)}
            />
          </div>
        ))}
      </div>
      <StatusMsg msg={msg} />
    </section>
  );
}

/* ---------- My area ---------- */

export function AreaCard({ user }: { user: ProfileResponse["user"] }) {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [selectedSlug, setSelectedSlug] = useState("");
  const [savedSlug, setSavedSlug] = useState<string | null>(user.areaSlug);
  const [msg, setMsg] = useState<Status>(null);

  const saveAreaMutation = useMutation({
    mutationFn: async (slug: string) => {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaSlug: slug }),
      });
      const data = (await res.json().catch(() => null)) as {
        nextAllowedAt?: string;
      } | null;
      if (!res.ok) {
        throw new Error(
          data?.nextAllowedAt
            ? x(
                `এলাকা আবার বদলানো যাবে ${formatNextAllowed(data.nextAllowedAt, lang)} থেকে।`,
                `You can change your area again from ${formatNextAllowed(data.nextAllowedAt, lang)}.`,
              )
            : "failed",
        );
      }
      return slug;
    },
    onSuccess: (slug) => {
      setSavedSlug(slug);
      setMsg({ ok: true, text: x("এলাকা সংরক্ষিত হয়েছে।", "Area saved.") });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) =>
      setMsg({
        ok: false,
        text:
          e instanceof Error && e.message !== "failed"
            ? e.message
            : x(
                "সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
                "Could not save. Try again.",
              ),
      }),
  });

  // The picker preselects the saved area (initialPath) and reports
  // its slug back, so Save stays disabled until the user actually
  // picks a different area.
  const changed = selectedSlug !== "" && selectedSlug !== savedSlug;
  const currentName =
    lang === "bn"
      ? (user.areaBn ?? user.areaEn)
      : (user.areaEn ?? user.areaBn);

  return (
    <section className={cardClass} aria-labelledby="settings-area">
      <h3 id="settings-area" className="font-bold">
        {x("আমার এলাকা", "My area")}
      </h3>
      <p className="text-[13px] text-muted">
        {currentName
          ? x(`এখনকার এলাকা: ${currentName}`, `Current area: ${currentName}`)
          : x(
              "এলাকা এখনো ঠিক করা হয়নি। নিচে থেকে বেছে নিন, অ্যাডমিন এলাকা চালু করলে এখানে দেখাবে।",
              "No area set yet. Choose below once an admin enables areas.",
            )}
      </p>
      <CascadeLocation
        autoSelect={false}
        initialPath={user.areaPath}
        onAreaChange={setSelectedSlug}
      />
      {user.areaNextAllowedAt && (
        <p className="text-[13px] text-muted">
          {x(
            `এলাকা আবার বদলানো যাবে ${formatNextAllowed(user.areaNextAllowedAt, lang)} থেকে।`,
            `You can change your area again from ${formatNextAllowed(user.areaNextAllowedAt, lang)}.`,
          )}
        </p>
      )}
      <div>
        <Btn
          st={
            !changed ||
            Boolean(user.areaNextAllowedAt) ||
            saveAreaMutation.isPending
              ? "disabled"
              : "default"
          }
          onClick={() => {
            if (!changed || saveAreaMutation.isPending) return;
            setMsg(null);
            saveAreaMutation.mutate(selectedSlug);
          }}
        >
          {saveAreaMutation.isPending
            ? x("সংরক্ষণ হচ্ছে…", "Saving…")
            : x("এলাকা সংরক্ষণ করুন", "Save area")}
        </Btn>
      </div>
      <StatusMsg msg={msg} />
    </section>
  );
}

/* ---------- Phone and OTP ---------- */

interface PhoneStatus {
  phone: string | null;
  verified: boolean;
  verificationRequired: boolean;
  otpAvailable: boolean;
}

// Server OTP errors arrive as stable codes; the copy shown to the
// user is localized here, never the raw bilingual server string.
const OTP_ERRORS: Record<string, [string, string]> = {
  invalid_phone: [
    "সঠিক ফোন নম্বর দিন, যেমন 01XXXXXXXXX।",
    "Enter a valid phone number, like 01XXXXXXXXX.",
  ],
  taken: [
    "এই নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।",
    "This number is already used by another account.",
  ],
  not_available: [
    "SMS দিয়ে ফোন যাচাই এখন চালু নেই।",
    "Phone verification by SMS is not available right now.",
  ],
  cooldown: [
    "কিছুক্ষণ পরে আবার কোড পাঠান।",
    "Please wait a little before requesting another code.",
  ],
  daily_limit: [
    "আজকের কোড পাঠানোর সীমা শেষ। পরে আবার চেষ্টা করুন।",
    "Today's code limit is finished. Please try again later.",
  ],
  send_failed: [
    "SMS পাঠানো যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
    "The SMS could not be sent. Please try again later.",
  ],
  invalid_code: [
    "কোডটি সঠিক নয়। SMS-এর ৬ সংখ্যার কোডটি আবার দেখুন।",
    "The code is not correct. Check the 6-digit code in the SMS again.",
  ],
  expired_code: [
    "কোডটির মেয়াদ শেষ। নতুন কোড পাঠান।",
    "The code has expired. Request a new code.",
  ],
};

/** Client mirror of the server normalizer, for flow decisions only. */
function normalizePhoneInput(raw: string): string | null {
  const digits = raw.replace(/[\s\-()]/g, "");
  let n = digits;
  if (n.startsWith("+880")) n = `0${n.slice(4)}`;
  else if (n.startsWith("880")) n = `0${n.slice(3)}`;
  return /^01[3-9]\d{8}$/.test(n) ? n : null;
}

export function PhoneCard() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [phoneMsg, setPhoneMsg] = useState<Status>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpMsg, setOtpMsg] = useState<Status>(null);
  const [resendIn, setResendIn] = useState(0);
  // The pending number the current code was sent to. It is not saved
  // on the account yet; confirming saves and verifies it together.
  // Editing the number to anything else resets this pending state.
  const [otpPhone, setOtpPhone] = useState<string | null>(null);

  const {
    data: phoneStatus,
    isPending: phoneLoading,
    isError: phoneError,
    refetch: refetchPhone,
  } = useQuery({
    queryKey: ["profile", "phone"],
    queryFn: () => apiGet<PhoneStatus>("/api/profile/phone"),
  });

  // Prefill once from the saved number, but never overwrite typing:
  // if the user started editing before the status loaded, their
  // input wins.
  const phoneDirty = useRef(false);
  const phonePrefilled = useRef(false);
  useEffect(() => {
    if (phoneStatus?.phone && !phonePrefilled.current && !phoneDirty.current) {
      phonePrefilled.current = true;
      setPhone(phoneStatus.phone);
    }
  }, [phoneStatus]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const otpErrorText = (code: string) => {
    const pair = OTP_ERRORS[code];
    return pair
      ? x(pair[0], pair[1])
      : x("কিছু ভুল হয়েছে। আবার চেষ্টা করুন।", "Something went wrong. Try again.");
  };

  const refreshPhone = () => {
    void queryClient.invalidateQueries({ queryKey: ["profile", "phone"] });
    void queryClient.invalidateQueries({ queryKey: ["profile"] });
  };

  const savePhoneMutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/profile/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: value }),
      });
      const data = (await res.json().catch(() => null)) as
        | (PhoneStatus & { code?: string })
        | null;
      if (!res.ok) throw new Error(data?.code ?? (res.status === 400 ? "invalid" : res.status === 409 ? "taken" : "failed"));
      return data as PhoneStatus;
    },
    onSuccess: (data) => {
      if (data?.phone) setPhone(data.phone);
      phoneDirty.current = false;
      setPhoneMsg({ ok: true, text: x("ফোন নম্বর সংরক্ষিত হয়েছে।", "Phone number saved.") });
      refreshPhone();
    },
    onError: (e) => {
      setPhoneMsg({
        ok: false,
        text:
          e.message === "invalid"
            ? x("সঠিক নম্বর দিন, যেমন 01XXXXXXXXX।", "Enter a valid number, like 01XXXXXXXXX.")
            : e.message === "taken"
              ? x(
                  "এই নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।",
                  "This number is already used by another account.",
                )
              : e.message === "verification_required"
                ? x(
                    "এই নম্বরটি SMS কোড দিয়ে যাচাই করলেই সংরক্ষিত হবে। কোড পাঠান বোতামটি ব্যবহার করুন।",
                    "This number is saved only after SMS verification. Use the Send code button.",
                  )
                : x("সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", "Could not save. Try again."),
      });
    },
  });
  const savingPhone = savePhoneMutation.isPending;

  const requestOtpMutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/profile/phone/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: value }),
      });
      const data = (await res.json().catch(() => null)) as {
        code?: string;
        phone?: string;
        resendAfterSeconds?: number;
        retryAfterSeconds?: number;
      } | null;
      if (!res.ok) {
        if (data?.retryAfterSeconds) setResendIn(data.retryAfterSeconds);
        throw new Error(data?.code ?? "failed");
      }
      return { data, sentTo: data?.phone ?? value };
    },
    onSuccess: ({ data, sentTo }) => {
      setOtpPhone(sentTo);
      setOtpCode("");
      setResendIn(data?.resendAfterSeconds ?? 60);
      setOtpMsg({
        ok: true,
        text: x(
          "SMS-এ ৬ সংখ্যার কোড পাঠানো হয়েছে। কোডটি ৫ মিনিটের মধ্যে ব্যবহার করুন।",
          "A 6-digit code was sent by SMS. Use it within 5 minutes.",
        ),
      });
    },
    onError: (e) => setOtpMsg({ ok: false, text: otpErrorText(e.message) }),
  });

  const confirmOtpMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/profile/phone/otp/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: otpPhone ?? phone, code: otpCode }),
      });
      const data = (await res.json().catch(() => null)) as
        | (PhoneStatus & { code?: string })
        | null;
      if (!res.ok) throw new Error(data?.code ?? "failed");
      return data as PhoneStatus;
    },
    onSuccess: (data) => {
      trackEvent("phone_verified", { method: "sms_otp" });
      setAnalyticsUserProperties({ phone_verified: true });
      if (data?.phone) setPhone(data.phone);
      phoneDirty.current = false;
      setOtpCode("");
      setOtpPhone(null);
      setResendIn(0);
      const done = x(
        "ফোন নম্বর যাচাই ও সংরক্ষণ হয়েছে।",
        "Phone number verified and saved.",
      );
      setOtpMsg({ ok: true, text: done });
      setPhoneMsg({ ok: true, text: done });
      refreshPhone();
    },
    onError: (e) => setOtpMsg({ ok: false, text: otpErrorText(e.message) }),
  });

  const required = Boolean(phoneStatus?.verificationRequired);
  const otpAvailable = Boolean(phoneStatus?.otpAvailable);
  const savedPhone = phoneStatus?.phone ?? null;
  const normalized = normalizePhoneInput(phone);
  const isSavedNumber = normalized !== null && normalized === savedPhone;
  const verifiedCurrent = Boolean(phoneStatus?.verified) && isSavedNumber;
  // Required + SMS: one smart flow, send code first, verify saves.
  const verifyFirst = required && otpAvailable;
  // Not required: plain save, then optional verify of the saved number.
  const optionalVerify =
    !required && otpAvailable && isSavedNumber && !verifiedCurrent;
  const showCodeBox = otpPhone !== null && (verifyFirst || optionalVerify);
  const busy =
    savingPhone || requestOtpMutation.isPending || confirmOtpMutation.isPending;

  const sendCode = () => {
    setOtpMsg(null);
    setPhoneMsg(null);
    if (!normalized) {
      setOtpMsg({ ok: false, text: otpErrorText("invalid_phone") });
      return;
    }
    requestOtpMutation.mutate(normalized);
  };

  const sendCodeLabel = requestOtpMutation.isPending
    ? x("পাঠানো হচ্ছে…", "Sending…")
    : resendIn > 0
      ? x(
          `আবার পাঠান (${num(resendIn, lang)} সেকেন্ড)`,
          `Resend in ${num(resendIn, lang)}s`,
        )
      : otpPhone
        ? x("আবার কোড পাঠান", "Resend code")
        : x("কোড পাঠান", "Send code");

  const codeBox = showCodeBox ? (
    <div className="grid gap-3 rounded-lg bg-surface2 border border-line p-3">
      <div className="grid gap-0.5">
        <span className="text-[14px] font-bold">
          {x("SMS কোডটি দিন", "Enter the SMS code")}
        </span>
        <span className="text-[13px] text-muted leading-relaxed">
          {x(
            `কোডটি ${num(otpPhone ?? "", lang)} নম্বরে পাঠানো হয়েছে। যাচাই হলেই এই নম্বরটি সংরক্ষিত হবে। নম্বর বদলালে নতুন করে কোড পাঠাতে হবে।`,
            `The code was sent to ${otpPhone ?? ""}. This number is saved only when verification succeeds. Changing the number means requesting a new code.`,
          )}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <label htmlFor="profile-otp" className="sr-only">
          {x("SMS কোড", "SMS code")}
        </label>
        <input
          id="profile-otp"
          name="otp"
          value={otpCode}
          disabled={confirmOtpMutation.isPending}
          onChange={(e) =>
            setOtpCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
          }
          placeholder="123456"
          inputMode="numeric"
          autoComplete="one-time-code"
          className={`${inputClass} tracking-[0.2em]`}
        />
        <Btn
          st={
            confirmOtpMutation.isPending || otpCode.length !== 6
              ? "disabled"
              : "default"
          }
          onClick={() => {
            setOtpMsg(null);
            confirmOtpMutation.mutate();
          }}
        >
          {confirmOtpMutation.isPending
            ? x("যাচাই হচ্ছে…", "Verifying…")
            : x("যাচাই ও সংরক্ষণ করুন", "Verify and save")}
        </Btn>
      </div>
      <StatusMsg msg={otpMsg} />
    </div>
  ) : null;

  return (
    <section
      id="settings-phone"
      className={`${cardClass} scroll-mt-24`}
      aria-labelledby="settings-phone-title"
    >
      <h3 id="settings-phone-title" className="font-bold">
        {x("ফোন নম্বর", "Phone number")}
      </h3>

      {phoneLoading ? (
        <div
          aria-busy="true"
          aria-label={x("ফোনের অবস্থা লোড হচ্ছে", "Loading phone status")}
        >
          <SkeletonAvatarRow compact />
        </div>
      ) : phoneError ? (
        <div className="grid gap-2 justify-items-start">
          <p className="text-[13px] text-bad" role="alert">
            {x(
              "ফোনের অবস্থা জানা যায়নি। আবার চেষ্টা করুন।",
              "Phone status could not be loaded. Try again.",
            )}
          </p>
          <Btn v="secondary" size="sm" onClick={() => void refetchPhone()}>
            {x("আবার চেষ্টা করুন", "Try again")}
          </Btn>
        </div>
      ) : (
        <>
          <div className="grid gap-2">
            <label
              htmlFor="profile-phone"
              className="text-[13px] font-semibold text-muted"
            >
              {x("মোবাইল নম্বর", "Mobile number")}
            </label>
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                value={phone}
                disabled={busy}
                onChange={(e) => {
                  phoneDirty.current = true;
                  const next = e.target.value;
                  setPhone(next);
                  // Changing the number resets the pending code: the
                  // old code can never verify a different number.
                  if (otpPhone && normalizePhoneInput(next) !== otpPhone) {
                    setOtpPhone(null);
                    setOtpCode("");
                    setOtpMsg({
                      ok: false,
                      text: x(
                        "নম্বর বদলেছে, তাই আগের কোডটি বাতিল হয়েছে। নতুন নম্বরে আবার কোড পাঠান।",
                        "The number changed, so the previous code is cancelled. Send a new code to the new number.",
                      ),
                    });
                  }
                }}
                placeholder="01XXXXXXXXX"
                inputMode="tel"
                autoComplete="tel"
                className={inputClass}
              />
              {verifyFirst ? (
                verifiedCurrent && !otpPhone ? (
                  <Btn st="disabled" icon="BadgeCheck">
                    {x("যাচাই করা হয়েছে", "Verified")}
                  </Btn>
                ) : (
                  <Btn
                    st={
                      requestOtpMutation.isPending || resendIn > 0 || !phone.trim()
                        ? "disabled"
                        : "default"
                    }
                    onClick={sendCode}
                  >
                    {sendCodeLabel}
                  </Btn>
                )
              ) : (
                <Btn
                  st={savingPhone || !phone.trim() || isSavedNumber ? "disabled" : "default"}
                  onClick={() => {
                    setPhoneMsg(null);
                    if (!normalized) {
                      setPhoneMsg({
                        ok: false,
                        text: x(
                          "সঠিক নম্বর দিন, যেমন 01XXXXXXXXX।",
                          "Enter a valid number, like 01XXXXXXXXX.",
                        ),
                      });
                      return;
                    }
                    savePhoneMutation.mutate(normalized);
                  }}
                >
                  {savingPhone
                    ? x("সংরক্ষণ হচ্ছে…", "Saving…")
                    : isSavedNumber
                      ? x("সংরক্ষিত", "Saved")
                      : x("সংরক্ষণ", "Save")}
                </Btn>
              )}
            </div>
            <p className="text-[12.5px] text-muted leading-relaxed">
              {verifyFirst
                ? verifiedCurrent
                  ? x(
                      "এই নম্বরটি যাচাই ও সংরক্ষণ করা আছে। নম্বর বদলাতে চাইলে নতুন নম্বর লিখে কোড পাঠান।",
                      "This number is verified and saved. To change it, enter the new number and send a code.",
                    )
                  : x(
                      "নম্বর লিখে কোড পাঠান, তারপর SMS কোডটি দিন। যাচাই হলেই নম্বরটি সংরক্ষিত হবে, ভুল নম্বর সংরক্ষিত হবে না।",
                      "Enter the number, send the code, then enter the SMS code. The number is saved only after verification, so a wrong number is never saved.",
                    )
                : required
                  ? x(
                      "SMS যাচাই এখন চালু নেই। নম্বরটি সংরক্ষণ করুন, প্রশাসক যাচাই করবেন।",
                      "SMS verification is not available right now. Save the number and an admin will verify it.",
                    )
                  : x(
                      "নম্বরটি সংরক্ষণ করলেই হবে, যাচাই বাধ্যতামূলক নয়।",
                      "Just save the number. Verification is not required.",
                    )}
            </p>
          </div>

          {savedPhone && (
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              {phoneStatus?.verified ? (
                <Badge t="ok">{x("যাচাই করা হয়েছে", "Verified")}</Badge>
              ) : required ? (
                <Badge t="warn">{x("যাচাই বাকি", "Verification pending")}</Badge>
              ) : (
                <Badge t="ok">{x("সংরক্ষিত", "Saved")}</Badge>
              )}
              <span className="text-muted tabular-nums">
                {num(savedPhone, lang)}
              </span>
            </div>
          )}

          {verifyFirst && codeBox}

          {optionalVerify && (
            <div className="grid gap-2">
              {!otpPhone && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface2 border border-line p-3">
                  <span className="text-[13px] text-muted leading-relaxed">
                    {x(
                      "চাইলে SMS কোড দিয়ে নম্বরটি যাচাই করে রাখতে পারেন। এটি ঐচ্ছিক।",
                      "You can also verify this number with an SMS code. This is optional.",
                    )}
                  </span>
                  <Btn
                    v="secondary"
                    st={
                      requestOtpMutation.isPending || resendIn > 0
                        ? "disabled"
                        : "default"
                    }
                    onClick={sendCode}
                  >
                    {sendCodeLabel}
                  </Btn>
                </div>
              )}
              {codeBox}
            </div>
          )}

          {!showCodeBox && <StatusMsg msg={otpMsg} />}
          <StatusMsg msg={phoneMsg} />
        </>
      )}

      <p className="text-[12px] text-muted">
        {x(
          "একটি নম্বর শুধু একটি অ্যাকাউন্টে ব্যবহার করা যায়। অন্যের নম্বর ব্যবহার করা হলে রিপোর্ট করা যাবে, আর প্রশাসক নম্বরটি সরিয়ে দিতে পারবেন।",
          "One number can be used by one account only. If someone uses your number, you can report it and an admin can remove it.",
        )}
      </p>
    </section>
  );
}

/* ---------- Modules ---------- */

export function ModulesCard() {
  const x = useT2();
  const lang = useLang();
  const { modules, isPending, isError, refetch } = useModulesState();
  return (
    <section className={cardClass} aria-labelledby="settings-modules">
      <h3 id="settings-modules" className="font-bold">
        {x("মডিউল", "Modules")}
      </h3>
      {isPending ? (
        <div
          className="grid gap-2"
          aria-busy="true"
          aria-label={x("মডিউল লোড হচ্ছে", "Loading modules")}
        >
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center justify-between gap-3" aria-hidden>
              <SkeletonInline className="h-4 w-36" />
              <SkeletonBlock className="h-6 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : isError || !modules ? (
        <div className="grid gap-2 justify-items-start">
          <p className="text-[13px] text-bad" role="alert">
            {x(
              "মডিউলের তালিকা লোড করা যায়নি।",
              "The module list could not be loaded.",
            )}
          </p>
          <Btn v="secondary" size="sm" onClick={() => void refetch()}>
            {x("আবার চেষ্টা করুন", "Try again")}
          </Btn>
        </div>
      ) : modules.length === 0 ? (
        <p className="text-[13px] text-muted">
          {x("এখনো কোনো মডিউল নেই।", "No modules yet.")}
        </p>
      ) : (
        <div className="grid gap-2">
          {modules.map((m) => (
            <div key={m.key} className="flex justify-between items-center gap-3">
              <span className="flex gap-2 items-center text-[14px]">
                <Icon n="BookOpen" s={18} />
                {lang === "bn" ? m.labelBn : m.labelEn}
              </span>
              {isModuleOn(modules, m.key) ? (
                <Badge t="ok">{x("চালু", "On")}</Badge>
              ) : (
                <Badge t="warn" icon="EyeOff">
                  {x("শীঘ্রই", "Soon")}
                </Badge>
              )}
            </div>
          ))}
        </div>
      )}
      <p className="text-[12px] text-muted">
        {x(
          "শুধু প্রশাসক চালু করা মডিউল এখানে দেখা যায়।",
          "Only admin-enabled modules appear here.",
        )}
      </p>
    </section>
  );
}

/* ---------- Danger zone ---------- */

const DELETE_ERRORS: Record<string, [string, string]> = {
  super_admin: [
    "সুপার অ্যাডমিন অ্যাকাউন্ট এখান থেকে মোছা যাবে না। আগে অন্য কাউকে সুপার অ্যাডমিন করুন।",
    "A Super Admin account cannot be deleted here. Make someone else Super Admin first.",
  ],
  has_blog_posts: [
    "আপনার লেখা ব্লগ পোস্ট আছে। অ্যাকাউন্ট মোছার আগে সেগুলো অন্য লেখকের নামে দিন বা মুছে ফেলুন।",
    "You have blog posts. Reassign or remove them before deleting the account.",
  ],
};

export function DangerZoneCard() {
  const x = useT2();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<Status>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      const data = (await res.json().catch(() => null)) as {
        code?: string;
      } | null;
      if (!res.ok) throw new Error(data?.code ?? "failed");
      return data;
    },
    onSuccess: () => {
      setOpen(false);
      void logoutToHome();
    },
    onError: (e) => {
      setOpen(false);
      const pair = DELETE_ERRORS[e.message];
      setMsg({
        ok: false,
        text: pair
          ? x(pair[0], pair[1])
          : x(
              "অ্যাকাউন্ট মোছা যায়নি। আবার চেষ্টা করুন।",
              "The account could not be deleted. Try again.",
            ),
      });
    },
  });

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleteMutation.isPending) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, deleteMutation.isPending]);

  return (
    <section
      className="bg-surface border border-bad-b rounded-lg p-4 grid gap-3"
      aria-labelledby="settings-danger"
    >
      <h3 id="settings-danger" className="font-bold text-bad">
        {x("বিপজ্জনক এলাকা", "Danger zone")}
      </h3>
      <p className="text-[13px] text-muted">
        {x(
          "অ্যাকাউন্ট মুছলে আপনার বিজ্ঞাপন, প্রস্তাব ও প্রিয় তালিকা স্থায়ীভাবে মুছে যাবে। এটি ফেরানো যাবে না।",
          "Deleting your account permanently removes your listings, proposals and favorites. This cannot be undone.",
        )}
      </p>
      <div>
        <Btn
          v="danger"
          icon="Trash2"
          onClick={() => {
            setMsg(null);
            setOpen(true);
          }}
        >
          {x("অ্যাকাউন্ট মুছুন", "Delete account")}
        </Btn>
      </div>
      <StatusMsg msg={msg} />

      {open && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            disabled={deleteMutation.isPending}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/50 cursor-default"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="relative w-full sm:w-[28rem] bg-surface border border-line rounded-xl shadow-xl p-5 grid gap-4"
          >
            <h4
              id="delete-account-title"
              className="font-serif font-bold text-[18px] flex items-center gap-2"
            >
              <Icon n="TriangleAlert" s={20} c="text-bad" />
              {x("অ্যাকাউন্ট মুছে ফেলবেন?", "Delete your account?")}
            </h4>
            <p className="text-[14px] text-muted">
              {x(
                "আপনার সব বিজ্ঞাপন, প্রস্তাব, প্রিয় তালিকা ও নোটিফিকেশন স্থায়ীভাবে মুছে যাবে এবং আপনি লগআউট হয়ে যাবেন। এটি ফেরানো যাবে না।",
                "All your listings, proposals, favorites and notifications will be permanently deleted and you will be signed out. This cannot be undone.",
              )}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                ref={cancelRef}
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setOpen(false)}
                className="inline-flex items-center h-11 px-4 rounded-[6px] border border-line font-semibold hover:bg-surface2 cursor-pointer disabled:opacity-60"
              >
                {x("বাতিল", "Cancel")}
              </button>
              <Btn
                v="danger"
                icon="Trash2"
                st={deleteMutation.isPending ? "disabled" : "default"}
                onClick={() => deleteMutation.mutate()}
              >
                {deleteMutation.isPending
                  ? x("মোছা হচ্ছে…", "Deleting…")
                  : x("হ্যাঁ, মুছে ফেলুন", "Yes, delete it")}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- Two-step verification (TOTP) ---------- */

/**
 * Shows the account's 2FA state on the profile and lets a normal
 * user regenerate backup codes or turn 2FA off (with a fresh code).
 * Admins and Super Admins must keep 2FA on; for them the Disable
 * button is shown disabled with a short explanation.
 */
export function TwoFactorCard() {
  const x = useT2();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [codes, setCodes] = useState<string[] | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Status>(null);
  const [retry, setRetry] = useState<(() => void) | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["auth", "totp-status"],
    queryFn: () =>
      apiGet<{
        totpEnabled: boolean;
        isAdmin: boolean;
        usersEnabled: boolean;
        usersRequired: boolean;
        backupCodesRemaining: number;
      }>("/api/auth/totp/status"),
    staleTime: 30_000,
  });

  const copyCodes = () => {
    if (!codes) return;
    const done = () => setCopied(true);
    const text = codes.join("\n");
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      done();
    }
  };

  const regenerate = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auth/totp/backup-codes", {
        method: "POST",
      });
      if (await responseNeedsTotp(res)) {
        setRetry(() => () => void regenerate());
        return;
      }
      if (!res.ok) throw new Error("failed");
      const d = (await res.json()) as { codes?: string[] };
      setCodes(d.codes ?? []);
      setCopied(false);
      void queryClient.invalidateQueries({ queryKey: ["auth", "totp-status"] });
    } catch {
      setMsg({
        ok: false,
        text: x("নতুন কোড তৈরি করা যায়নি।", "Could not create new codes."),
      });
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auth/totp/disable", { method: "POST" });
      if (await responseNeedsTotp(res)) {
        setRetry(() => () => void disable());
        return;
      }
      const d = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setMsg({
          ok: false,
          text:
            d?.error === "admin_totp_required"
              ? x(
                  "Admin account থেকে দুই ধাপের যাচাই বন্ধ করা যাবে না।",
                  "Two-step verification cannot be turned off for an admin account.",
                )
              : x("বন্ধ করা যায়নি।", "Could not turn it off."),
        });
        return;
      }
      setMsg({
        ok: true,
        text: x("দুই ধাপের যাচাই বন্ধ হয়েছে।", "Two-step verification is off."),
      });
      void queryClient.invalidateQueries({ queryKey: ["auth", "totp-status"] });
    } catch {
      setMsg({
        ok: false,
        text: x("বন্ধ করা যায়নি।", "Could not turn it off."),
      });
    } finally {
      setBusy(false);
    }
  };

  const enabled = data?.totpEnabled === true;
  const isAdmin = data?.isAdmin === true;

  return (
    <section className={cardClass} aria-labelledby="settings-2fa">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 id="settings-2fa" className="font-semibold">
          {x("দুই ধাপের যাচাই", "Two-step verification")}
        </h2>
        {!isLoading && (
          <Badge t={enabled ? "ok" : "mute"}>
            {enabled ? x("চালু", "On") : x("বন্ধ", "Off")}
          </Badge>
        )}
      </div>
      <p className="text-[13px] text-muted">
        {x(
          "Authenticator অ্যাপ দিয়ে লগইন ও গুরুত্বপূর্ণ কাজে একটি অতিরিক্ত কোড লাগবে।",
          "An extra code from your Authenticator app is required for sign-in and important actions.",
        )}
      </p>

      {isLoading ? (
        <SkeletonInline className="h-9 w-40" />
      ) : enabled ? (
        <div className="grid gap-3">
          <p className="text-[13px] text-muted">
            {x(
              `অবশিষ্ট ব্যাকআপ কোড: ${num(data?.backupCodesRemaining ?? 0, "bn")}`,
              `Backup codes remaining: ${data?.backupCodesRemaining ?? 0}`,
            )}
          </p>
          <div className="flex gap-2 flex-wrap">
            <Btn
              v="secondary"
              icon="KeyRound"
              st={busy ? "disabled" : "default"}
              onClick={() => void regenerate()}
            >
              {x("নতুন ব্যাকআপ কোড", "New backup codes")}
            </Btn>
            {isAdmin ? (
              <Btn v="secondary" icon="Lock" st="disabled">
                {x("বন্ধ করা যাবে না (Admin)", "Cannot turn off (admin)")}
              </Btn>
            ) : (
              <Btn
                v="danger"
                icon="ShieldOff"
                st={busy ? "disabled" : "default"}
                onClick={() => void disable()}
              >
                {x("দুই ধাপের যাচাই বন্ধ করুন", "Turn off two-step")}
              </Btn>
            )}
          </div>
          {isAdmin && (
            <p className="text-[12px] text-muted">
              {x(
                "Admin account-এ দুই ধাপের যাচাই বাধ্যতামূলক, তাই বন্ধ করার অপশন নেই।",
                "Two-step verification is mandatory for admin accounts, so it cannot be turned off.",
              )}
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-2 justify-items-start">
          <Btn
            icon="ShieldCheck"
            onClick={() => {
              router.push("/totp-setup?next=/profile");
            }}
          >
            {x("দুই ধাপের যাচাই চালু করুন", "Turn on two-step verification")}
          </Btn>
          {data?.usersRequired && (
            <p className="text-[12px] text-bad">
              {x(
                "এই সাইটে দুই ধাপের যাচাই বাধ্যতামূলক।",
                "Two-step verification is required on this site.",
              )}
            </p>
          )}
        </div>
      )}

      <StatusMsg msg={msg} />

      {codes && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center p-4">
          <div aria-hidden className="absolute inset-0 bg-black/50" />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-3 w-full sm:w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <h3 className="font-serif font-bold text-[18px]">
              {x("ব্যাকআপ কোড", "Backup codes")}
            </h3>
            <p className="text-[13px] text-muted">
              {x(
                "এখনই সংরক্ষণ করুন — এটি আর দেখানো হবে না। প্রতিটি কোড একবারই কাজ করে।",
                "Save them now — they will not be shown again. Each code works once.",
              )}
            </p>
            <ul className="grid grid-cols-2 gap-2 font-mono text-[15px]">
              {codes.map((c) => (
                <li
                  key={c}
                  className="px-3 py-2 rounded-lg bg-surface2 border border-line text-center tracking-wide"
                >
                  {c}
                </li>
              ))}
            </ul>
            <div className="flex gap-2 flex-wrap">
              <Btn v="secondary" icon={copied ? "Check" : "Copy"} onClick={copyCodes}>
                {copied ? x("কপি হয়েছে", "Copied") : x("সব কোড কপি করুন", "Copy all codes")}
              </Btn>
              <Btn onClick={() => setCodes(null)}>
                {x("বন্ধ করুন", "Done")}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {retry && (
        <TotpConfirmModal
          title={x("নিশ্চিত করতে কোড দিন", "Enter your code to continue")}
          onClose={() => setRetry(null)}
          onVerified={() => {
            const run = retry;
            setRetry(null);
            run();
          }}
        />
      )}
    </section>
  );
}
