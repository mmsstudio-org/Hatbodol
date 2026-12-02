"use client";

import { useState } from "react";
import { useT2, useSetLang, useLang } from "@/lib/i18n";
import {
  Badge,
  Btn,
  Icon,
  Segmented,
  Switch,
  ThemeSwitcher,
} from "@/components/ui";

export default function SettingsClient() {
  const x = useT2();
  const lang = useLang();
  const setLang = useSetLang();
  const [notif, setNotif] = useState({ proposal: true, reserve: true, report: false });
  const [otp, setOtp] = useState("");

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
        <div className="flex justify-between items-center">
          <span className="flex gap-2 items-center">
            <Icon n="BookOpen" s={18} />
            {x("পুরনো বই", "Used Books")}
          </span>
          <Badge t="ok">{x("চালু", "On")}</Badge>
        </div>
        <div className="flex justify-between items-center">
          <span className="flex gap-2 items-center">
            <Icon n="BookPlus" s={18} />
            {x("নতুন বই", "New Books")}
          </span>
          <Badge t="warn" icon="EyeOff">
            {x("শীঘ্রই", "Soon")}
          </Badge>
        </div>
        <p className="text-[12px] text-muted">
          {x(
            "শুধু প্রশাসক চালু করা মডিউল এখানে দেখা যায়।",
            "Only admin-enabled modules appear here.",
          )}
        </p>
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
        <b>{x("ফোন ওটিপি", "Phone OTP")}</b>
        <div className="flex gap-2">
          <input
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="01XXX-XXXXXX"
            className="flex-1 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          <Btn>{x("ওটিপি", "OTP")}</Btn>
        </div>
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