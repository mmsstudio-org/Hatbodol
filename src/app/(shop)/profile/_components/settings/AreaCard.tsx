"use client";

// HatBadal — profile settings card. Split out of
// SettingsSections.tsx; behaviour unchanged.

import { useState } from "react";
import { formatLocation } from "@/lib/location-display";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLang, useT2 } from "@/lib/i18n";
import { Btn, CascadeLocation } from "@/components/ui";
import type { ProfileResponse } from "../profile-types";
import {
  StatusMsg, cardClass, formatNextAllowed, type Status,
} from "./settings-shared";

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
  const currentName = user.areaBn
    ? formatLocation(
        {
          areaBn: user.areaBn,
          areaEn: user.areaEn ?? user.areaBn,
          upazilaBn: user.upazilaBn ?? null,
          upazilaEn: user.upazilaEn ?? null,
          districtBn: user.districtBn ?? null,
          districtEn: user.districtEn ?? null,
        },
        lang,
        true,
      )
    : null;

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
