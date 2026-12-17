"use client";

// HatBadal — profile settings card. Split out of
// SettingsSections.tsx; behaviour unchanged.

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useT2 } from "@/lib/i18n";
import { Switch } from "@/components/ui";
import type { NotifyPrefs } from "../profile-types";
import { StatusMsg, cardClass, type Status } from "./settings-shared";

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
      x("প্রস্তাবের নোটিফিকেশন", "Proposal notifications"),
      x("নতুন প্রস্তাব ও প্রস্তাবের সিদ্ধান্ত", "New proposals and proposal decisions"),
    ],
    [
      "reserve",
      x("রিজার্ভ ও বিক্রির নোটিফিকেশন", "Reserve and sale notifications"),
      x("গ্রহণ, রিজার্ভ, স্মরণিকা, মেয়াদ ও বিক্রি", "Accept, reserve, reminders, expiry and sold"),
    ],
    [
      "email",
      x("ইমেইল নোটিফিকেশন", "Email notifications"),
      x(
        "গুরুত্বপূর্ণ ঘটনায় নিবন্ধিত ইমেইলে জানানো হবে",
        "Key events emailed to your registered address",
      ),
    ],
    [
      "report",
      x("রিপোর্টের নোটিফিকেশন", "Report notifications"),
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
          "এই সুইচগুলো ফোন/ব্রাউজারের নোটিফিকেশন নিয়ন্ত্রণ করে। অ্যাপের ভিতরের নোটিফিকেশন (ঘণ্টা) সবসময়ই থাকবে, যাতে ইতিহাস হারিয়ে না যায়।",
          "These switches control phone/browser notifications. In-app notifications (the bell) always stay, so your history is never lost.",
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
