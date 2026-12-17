"use client";

// HatBadal — shared bits for the profile settings cards.
// Split out of SettingsSections.tsx.

export type Status = { ok: boolean; text: string } | null;

export function StatusMsg({ msg }: { msg: Status }) {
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

export const cardClass = "bg-surface border border-line rounded-lg p-4 grid gap-3 min-w-0 w-full max-w-full";

/** Next-allowed date in the UI language; bn-BD gives Bangla digits. */
export function formatNextAllowed(iso: string, lang: string): string {
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

export const inputClass =
  "w-full flex-1 min-w-0 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:opacity-60";
