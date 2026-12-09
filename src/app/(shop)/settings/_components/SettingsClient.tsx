"use client";

import { useEffect, useState } from "react";
import { useT2, useSetLang, useLang } from "@/lib/i18n";
import { isModuleOn, useModules } from "@/lib/modules-client";
import {
  Badge,
  Btn,
  Icon,
  Segmented,
  Switch,
  ThemeSwitcher,
} from "@/components/ui";

interface PhoneStatus {
  phone: string | null;
  verified: boolean;
  verificationRequired: boolean;
}

export default function SettingsClient() {
  const x = useT2();
  const lang = useLang();
  const setLang = useSetLang();
  const [notif, setNotif] = useState({ proposal: true, reserve: true, report: false });
  const [phone, setPhone] = useState("");
  const [phoneStatus, setPhoneStatus] = useState<PhoneStatus | null>(null);
  const [phoneMsg, setPhoneMsg] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);
  const modules = useModules();

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/profile/phone")
      .then(async (res) => {
        if (cancelled || !res.ok) return;
        const d = (await res.json()) as PhoneStatus;
        setPhoneStatus(d);
        if (d.phone) setPhone(d.phone);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const savePhone = async () => {
    setSavingPhone(true);
    setPhoneMsg("");
    try {
      const res = await fetch("/api/profile/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      if (res.status === 400) {
        setPhoneMsg(
          x(
            "সঠিক নম্বর দিন, যেমন 01XXXXXXXXX।",
            "Enter a valid number, like 01XXXXXXXXX.",
          ),
        );
        return;
      }
      if (res.status === 409) {
        setPhoneMsg(
          x(
            "এই নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।",
            "This number is already used by another account.",
          ),
        );
        return;
      }
      if (!res.ok) {
        setPhoneMsg(
          x("সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", "Could not save. Try again."),
        );
        return;
      }
      const d = (await res.json()) as PhoneStatus;
      setPhoneStatus(d);
      setPhoneMsg(x("ফোন নম্বর সংরক্ষিত হয়েছে।", "Phone number saved."));
    } catch {
      setPhoneMsg(
        x("সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", "Could not save. Try again."),
      );
    } finally {
      setSavingPhone(false);
    }
  };

  return (
    <div className="container py-4 md:py-6">
      <div className="max-w-[680px] grid gap-4">
      <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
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

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
        <b>{x("মডিউল", "Modules")}</b>
        {modules === null ? (
          <p className="text-[13px] text-muted">
            {x("লোড হচ্ছে…", "Loading…")}
          </p>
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
        {phoneStatus?.phone && (
          <div className="flex items-center gap-2 text-[13px]">
            {phoneStatus.verified ? (
              <Badge t="ok">{x("যাচাই করা হয়েছে", "Verified")}</Badge>
            ) : phoneStatus.verificationRequired ? (
              <span className="text-muted">
                {x(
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
        {phoneMsg && <p className="text-[13px] text-muted">{phoneMsg}</p>}
        <p className="text-[12px] text-muted">
          {x(
            "একটি নম্বর শুধু একটি অ্যাকাউন্টে ব্যবহার করা যায়। অন্যের নম্বর ব্যবহার করা হলে রিপোর্ট করা যাবে, আর প্রশাসক নম্বরটি সরিয়ে দিতে পারবেন।",
            "One number can be used by one account only. If someone uses your number, you can report it and an admin can remove it.",
          )}
        </p>
      </div>

      <Btn v="danger" icon="Trash2" full>
        {x("অ্যাকাউন্ট মুছুন", "Delete account")}
      </Btn>
      <p className="text-[12px] text-muted text-center">
        {x(
          "অ্যাকাউন্ট মুছলে আপনার বিজ্ঞাপন ও প্রস্তাব মুছে যাবে।",
          "Deleting your account removes your listings and proposals.",
        )}
      </p>
      </div>
    </div>
  );
}