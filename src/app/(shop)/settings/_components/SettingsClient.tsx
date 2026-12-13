"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2, useSetLang, useLang } from "@/lib/i18n";
import { isModuleOn, useModules } from "@/lib/modules-client";
import PushSettingsCard from "./PushSettingsCard";
import { setAnalyticsUserProperties, trackEvent } from "@/lib/analytics";
import {
  Badge,
  Btn,
  CascadeLocation,
  Icon,
  Segmented,
  Switch,
  SkeletonAvatarRow,
  SkeletonBlock,
  SkeletonInline,
  ThemeSwitcher,
} from "@/components/ui";

interface PhoneStatus {
  phone: string | null;
  verified: boolean;
  verificationRequired: boolean;
  otpAvailable: boolean;
}

export default function SettingsClient() {
  const x = useT2();
  const lang = useLang();
  const setLang = useSetLang();
  const [notif, setNotif] = useState({ proposal: true, reserve: true, report: false });
  const [phone, setPhone] = useState("");
  const [phoneMsg, setPhoneMsg] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpMsg, setOtpMsg] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [areaSlug, setAreaSlug] = useState("");
  const [areaMsg, setAreaMsg] = useState("");
  const modules = useModules();
  const queryClient = useQueryClient();

  const { data: phoneStatus, isPending: phoneLoading } = useQuery({
    queryKey: ["profile", "phone"],
    queryFn: () => apiGet<PhoneStatus>("/api/profile/phone").catch(() => null),
  });
  // Prefill the input once from the saved number.
  const phonePrefilled = useRef(false);
  useEffect(() => {
    if (phoneStatus?.phone && !phonePrefilled.current) {
      phonePrefilled.current = true;
      setPhone(phoneStatus.phone);
    }
  }, [phoneStatus]);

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
      setPhoneMsg(x("ফোন নম্বর সংরক্ষিত হয়েছে।", "Phone number saved."));
      void queryClient.invalidateQueries({ queryKey: ["profile", "phone"] });
    },
    onError: (e) => {
      if (e.message === "invalid") {
        setPhoneMsg(
          x(
            "সঠিক নম্বর দিন, যেমন 01XXXXXXXXX।",
            "Enter a valid number, like 01XXXXXXXXX.",
          ),
        );
      } else if (e.message === "used") {
        setPhoneMsg(
          x(
            "এই নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।",
            "This number is already used by another account.",
          ),
        );
      } else {
        setPhoneMsg(
          x("সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", "Could not save. Try again."),
        );
      }
    },
  });
  const savingPhone = savePhoneMutation.isPending;

  const savePhone = () => {
    setPhoneMsg("");
    savePhoneMutation.mutate(phone);
  };

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const requestOtpMutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/profile/phone/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: value }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        resendAfterSeconds?: number;
        retryAfterSeconds?: number;
      } | null;
      if (!res.ok) {
        if (data?.retryAfterSeconds) setResendIn(data.retryAfterSeconds);
        throw new Error(data?.error ?? "failed");
      }
      return data;
    },
    onSuccess: (data) => {
      setResendIn(data?.resendAfterSeconds ?? 60);
      setOtpMsg(
        x(
          "SMS-এ ৬ সংখ্যার কোড পাঠানো হয়েছে। কোডটি ৫ মিনিটের মধ্যে ব্যবহার করুন।",
          "A 6-digit code was sent by SMS. Use it within 5 minutes.",
        ),
      );
    },
    onError: (e) => setOtpMsg(e.message),
  });

  const confirmOtpMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/profile/phone/otp/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: otpCode }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) throw new Error(data?.error ?? "failed");
      return data;
    },
    onSuccess: () => {
      trackEvent("phone_verified", { method: "sms_otp" });
      setAnalyticsUserProperties({ phone_verified: true });
      setOtpCode("");
      setOtpMsg(x("ফোন নম্বর যাচাই হয়েছে।", "Phone number verified."));
      setPhoneMsg(x("ফোন নম্বর যাচাই হয়েছে।", "Phone number verified."));
      void queryClient.invalidateQueries({ queryKey: ["profile", "phone"] });
    },
    onError: (e) => setOtpMsg(e.message),
  });

  const { data: profileData } = useQuery({
    queryKey: ["profile"],
    queryFn: () =>
      apiGet<{ user: { areaBn: string | null; areaEn: string | null } }>(
        "/api/profile",
      ).catch(() => null),
  });

  const saveAreaMutation = useMutation({
    mutationFn: async (slug: string) => {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaSlug: slug }),
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => {
      setAreaMsg(x("এলাকা সংরক্ষিত হয়েছে।", "Area saved."));
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: () =>
      setAreaMsg(
        x("সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", "Could not save. Try again."),
      ),
  });

  const showOtp =
    Boolean(phoneStatus?.otpAvailable) &&
    !(phoneStatus?.verified && phone === phoneStatus.phone);

  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <h1 className="font-serif font-bold text-[24px] md:text-[28px] lg:col-span-2">
        {x("সেটিংস", "Settings")}
      </h1>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
        <b>{x("ভাষা", "Language")}</b>
        <Segmented
          items={[x("বাংলা", "Bengali"), "English"]}
          active={lang === "bn" ? 0 : 1}
          onChange={(i) => setLang(i === 0 ? "bn" : "en")}
        />
        <b className="mt-1">{x("থিম", "Theme")}</b>
        <ThemeSwitcher />
      </div>

      <div className="bg-surface border border-line rounded-lg p-4">
        {(
          [
            ["proposal", x("নতুন প্রস্তাব", "New proposal"), notif.proposal],
            ["reserve", x("রিজার্ভের স্মরণিকা", "Reserve reminder"), notif.reserve],
            ["report", x("রিপোর্টের হালনাগাদ", "Report update"), notif.report],
          ] as const
        ).map(([key, label, on]) => (
          <div
            key={key}
            className="flex justify-between items-center min-h-12"
          >
            <span>{label}</span>
            <Switch
              on={on}
              onChange={(v) => setNotif((p) => ({ ...p, [key]: v }))}
            />
          </div>
        ))}
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
        <b>{x("আমার এলাকা", "My area")}</b>
        <p className="text-[13px] text-muted">
          {profileData?.user?.areaBn
            ? x(
                `এখনকার এলাকা: ${profileData.user.areaBn}`,
                `Current area: ${profileData.user.areaEn ?? profileData.user.areaBn}`,
              )
            : x(
                "এলাকা এখনো ঠিক করা হয়নি। নিচে থেকে বেছে নিন, অ্যাডমিন এলাকা চালু করলে এখানে দেখাবে।",
                "No area set yet. Choose below once an admin enables areas.",
              )}
        </p>
        <CascadeLocation onAreaChange={setAreaSlug} />
        <Btn
          st={!areaSlug || saveAreaMutation.isPending ? "disabled" : "default"}
          onClick={() => {
            if (!areaSlug || saveAreaMutation.isPending) return;
            setAreaMsg("");
            saveAreaMutation.mutate(areaSlug);
          }}
        >
          {saveAreaMutation.isPending
            ? x("সংরক্ষণ হচ্ছে…", "Saving…")
            : x("এলাকা সংরক্ষণ করুন", "Save area")}
        </Btn>
        {areaMsg && <p className="text-[13px] text-muted">{areaMsg}</p>}
      </div>

      <PushSettingsCard />

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
        <b>{x("মডিউল", "Modules")}</b>
        {modules === null ? (
          <div className="grid gap-2" aria-busy="true" aria-label={x("মডিউল লোড হচ্ছে", "Loading modules")}>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center justify-between gap-3" aria-hidden>
                <SkeletonInline className="h-4 w-36" />
                <SkeletonBlock className="h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
        ) : (
          modules.map((m) => (
            <div key={m.key} className="flex justify-between items-center">
              <span className="flex gap-2 items-center">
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
          ))
        )}
        <p className="text-[12px] text-muted">
          {x(
            "শুধু প্রশাসক চালু করা মডিউল এখানে দেখা যায়।",
            "Only admin-enabled modules appear here.",
          )}
        </p>
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
        <b>{x("ফোন নম্বর", "Phone number")}</b>
        <div className="flex gap-2">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            inputMode="tel"
            className="flex-1 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          <Btn st={savingPhone ? "disabled" : "default"} onClick={() => void savePhone()}>
            {savingPhone
              ? x("সংরক্ষণ হচ্ছে…", "Saving…")
              : x("সংরক্ষণ", "Save")}
          </Btn>
        </div>
        {phoneLoading && (
          <div aria-busy="true" aria-label={x("ফোনের অবস্থা লোড হচ্ছে", "Loading phone status")}>
            <SkeletonAvatarRow compact />
          </div>
        )}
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
            <b className="text-[14px]">
              {x("SMS কোড দিয়ে যাচাই করুন", "Verify with an SMS code")}
            </b>
            <div className="flex gap-2 flex-wrap">
              <Btn
                v="secondary"
                st={
                  requestOtpMutation.isPending || resendIn > 0
                    ? "disabled"
                    : "default"
                }
                onClick={() => {
                  setOtpMsg("");
                  requestOtpMutation.mutate(phone);
                }}
              >
                {requestOtpMutation.isPending
                  ? x("পাঠানো হচ্ছে…", "Sending…")
                  : resendIn > 0
                    ? x(
                        `আবার পাঠান (${resendIn} সেকেন্ড)`,
                        `Resend in ${resendIn}s`,
                      )
                    : x("কোড পাঠান", "Send code")}
              </Btn>
              <input
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                }
                placeholder="123456"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="flex-1 min-w-32 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] tracking-[0.2em] focus:border-accent"
              />
              <Btn
                st={
                  confirmOtpMutation.isPending || otpCode.length !== 6
                    ? "disabled"
                    : "default"
                }
                onClick={() => {
                  setOtpMsg("");
                  confirmOtpMutation.mutate();
                }}
              >
                {confirmOtpMutation.isPending
                  ? x("যাচাই হচ্ছে…", "Verifying…")
                  : x("যাচাই করুন", "Verify")}
              </Btn>
            </div>
            {otpMsg && <p className="text-[13px] text-muted">{otpMsg}</p>}
          </div>
        )}
        {phoneMsg && <p className="text-[13px] text-muted">{phoneMsg}</p>}
        <p className="text-[12px] text-muted">
          {x(
            "একটি নম্বর শুধু একটি অ্যাকাউন্টে ব্যবহার করা যায়। অন্যের নম্বর ব্যবহার করা হলে রিপোর্ট করা যাবে, আর প্রশাসক নম্বরটি সরিয়ে দিতে পারবেন।",
            "One number can be used by one account only. If someone uses your number, you can report it and an admin can remove it.",
          )}
        </p>
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
        <b>{x("অ্যাকাউন্ট", "Account")}</b>
        <Btn v="danger" icon="Trash2" full>
          {x("অ্যাকাউন্ট মুছুন", "Delete account")}
        </Btn>
      </div>
      <p className="text-[12px] text-muted text-center lg:col-span-2">
        {x(
          "অ্যাকাউন্ট মুছলে আপনার বিজ্ঞাপন ও প্রস্তাব মুছে যাবে।",
          "Deleting your account removes your listings and proposals.",
        )}
      </p>
      </div>
    </div>
  );
}