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
        <ThemeSwitcher />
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

  const rows: [keyof NotifyPrefs, string][] = [
    ["proposal", x("নতুন প্রস্তাব", "New proposal")],
    ["reserve", x("রিজার্ভের স্মরণিকা", "Reserve reminder")],
    ["report", x("রিপোর্টের হালনাগাদ", "Report update")],
  ];

  return (
    <section className={cardClass} aria-labelledby="settings-notifications">
      <h3 id="settings-notifications" className="font-bold">
        {x("নোটিফিকেশনের পছন্দ", "Notification preferences")}
      </h3>
      <div>
        {rows.map(([key, label]) => (
          <div key={key} className="flex justify-between items-center min-h-12 gap-3">
            <span className="text-[14px]">{label}</span>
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
      if (!res.ok) throw new Error("failed");
      return slug;
    },
    onSuccess: (slug) => {
      setSavedSlug(slug);
      setMsg({ ok: true, text: x("এলাকা সংরক্ষিত হয়েছে।", "Area saved.") });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: () =>
      setMsg({
        ok: false,
        text: x(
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
      <div>
        <Btn
          st={!changed || saveAreaMutation.isPending ? "disabled" : "default"}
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

export function PhoneCard() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [phoneMsg, setPhoneMsg] = useState<Status>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpMsg, setOtpMsg] = useState<Status>(null);
  const [resendIn, setResendIn] = useState(0);
  // The number the current code was sent to. Confirming always uses
  // this snapshot, so editing the phone field after requesting a
  // code can never verify the wrong number.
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

  const savePhoneMutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/profile/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: value }),
      });
      if (res.status === 400) throw new Error("invalid");
      if (res.status === 409) throw new Error("used");
      if (!res.ok) throw new Error("failed");
      return (await res.json()) as PhoneStatus;
    },
    onSuccess: () => {
      setPhoneMsg({ ok: true, text: x("ফোন নম্বর সংরক্ষিত হয়েছে।", "Phone number saved.") });
      void queryClient.invalidateQueries({ queryKey: ["profile", "phone"] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => {
      setPhoneMsg({
        ok: false,
        text:
          e.message === "invalid"
            ? x("সঠিক নম্বর দিন, যেমন 01XXXXXXXXX।", "Enter a valid number, like 01XXXXXXXXX.")
            : e.message === "used"
              ? x(
                  "এই নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।",
                  "This number is already used by another account.",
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
        resendAfterSeconds?: number;
        retryAfterSeconds?: number;
      } | null;
      if (!res.ok) {
        if (data?.retryAfterSeconds) setResendIn(data.retryAfterSeconds);
        throw new Error(data?.code ?? "failed");
      }
      return { data, sentTo: value };
    },
    onSuccess: ({ data, sentTo }) => {
      setOtpPhone(sentTo);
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
      const data = (await res.json().catch(() => null)) as {
        code?: string;
      } | null;
      if (!res.ok) throw new Error(data?.code ?? "failed");
      return data;
    },
    onSuccess: () => {
      trackEvent("phone_verified", { method: "sms_otp" });
      setAnalyticsUserProperties({ phone_verified: true });
      setOtpCode("");
      setOtpPhone(null);
      const done = x("ফোন নম্বর যাচাই হয়েছে।", "Phone number verified.");
      setOtpMsg({ ok: true, text: done });
      setPhoneMsg({ ok: true, text: done });
      void queryClient.invalidateQueries({ queryKey: ["profile", "phone"] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => setOtpMsg({ ok: false, text: otpErrorText(e.message) }),
  });

  const showOtp =
    Boolean(phoneStatus?.otpAvailable) &&
    !(phoneStatus?.verified && phone === phoneStatus.phone);
  const phoneChangedAfterOtp = otpPhone !== null && phone !== otpPhone;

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
            <div className="flex gap-2">
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                value={phone}
                disabled={savingPhone}
                onChange={(e) => {
                  phoneDirty.current = true;
                  setPhone(e.target.value);
                }}
                placeholder="01XXXXXXXXX"
                inputMode="tel"
                autoComplete="tel"
                className={inputClass}
              />
              <Btn
                st={savingPhone ? "disabled" : "default"}
                onClick={() => {
                  setPhoneMsg(null);
                  savePhoneMutation.mutate(phone);
                }}
              >
                {savingPhone
                  ? x("সংরক্ষণ হচ্ছে…", "Saving…")
                  : x("সংরক্ষণ", "Save")}
              </Btn>
            </div>
          </div>

          {phoneStatus?.phone && (
            <div className="flex items-center gap-2 text-[13px]">
              {phoneStatus.verified ? (
                <Badge t="ok">{x("যাচাই করা হয়েছে", "Verified")}</Badge>
              ) : phoneStatus.verificationRequired ? (
                <span className="text-muted">
                  {phoneStatus.otpAvailable
                    ? x(
                        "যাচাই বাকি আছে, SMS কোড দিয়ে যাচাই করুন।",
                        "Verification pending. Verify with the SMS code.",
                      )
                    : x(
                        "যাচাই বাকি আছে, প্রশাসক যাচাই করবেন।",
                        "Verification pending, an admin will verify it.",
                      )}
                </span>
              ) : (
                <span className="text-muted">
                  {x(
                    "ফোন সংরক্ষিত আছে, যাচাই লাগবে না।",
                    "Phone saved, no verification needed.",
                  )}
                </span>
              )}
            </div>
          )}

          {showOtp && (
            <div className="grid gap-2 rounded-lg bg-surface2 border border-line p-3">
              <span className="text-[14px] font-bold">
                {x("SMS কোড দিয়ে যাচাই করুন", "Verify with an SMS code")}
              </span>
              <div className="flex gap-2 flex-wrap">
                <Btn
                  v="secondary"
                  st={
                    requestOtpMutation.isPending || resendIn > 0
                      ? "disabled"
                      : "default"
                  }
                  onClick={() => {
                    setOtpMsg(null);
                    requestOtpMutation.mutate(phone);
                  }}
                >
                  {requestOtpMutation.isPending
                    ? x("পাঠানো হচ্ছে…", "Sending…")
                    : resendIn > 0
                      ? x(
                          `আবার পাঠান (${num(resendIn, lang)} সেকেন্ড)`,
                          `Resend in ${num(resendIn, lang)}s`,
                        )
                      : x("কোড পাঠান", "Send code")}
                </Btn>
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
                  className={`${inputClass} basis-32 tracking-[0.2em]`}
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
                    : x("যাচাই করুন", "Verify")}
                </Btn>
              </div>
              {phoneChangedAfterOtp && (
                <p className="text-[13px] text-muted">
                  {x(
                    `কোডটি ${otpPhone} নম্বরে পাঠানো হয়েছে। যাচাই ওই নম্বরেই হবে।`,
                    `The code was sent to ${otpPhone}. Verification will use that number.`,
                  )}
                </p>
              )}
              <StatusMsg msg={otpMsg} />
            </div>
          )}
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
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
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
