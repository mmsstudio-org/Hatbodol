"use client";

// HatBadal — profile settings card. Split out of
// SettingsSections.tsx; behaviour unchanged.

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLang, useT2 } from "@/lib/i18n";
import { Btn } from "@/components/ui";
import type { ProfileResponse } from "../profile-types";
import {
  StatusMsg, cardClass, formatNextAllowed, inputClass, type Status,
} from "./settings-shared";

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
      <p className="text-[13px] text-muted break-words min-w-0">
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
      <div className="grid gap-2 min-[420px]:grid-cols-[minmax(0,1fr)_auto]">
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
        <p className="text-[13px] text-muted break-words min-w-0">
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
