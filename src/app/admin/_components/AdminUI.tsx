"use client";

import type { ReactNode } from "react";
import { num, useLang, useT2, type Lang } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";

export function Card({
  children,
  className = "",
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`bg-surface border border-line rounded-lg p-4 ${onClick ? "cursor-pointer transition-colors hover:border-accent/60" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Whole-card click to the product page. Clicks that land on a real
 * control inside the card (button, link, switch, input) never
 * navigate, so Hide / Reject / Delete / Approve keep working.
 * Opens a new tab so the admin queue keeps its place. Keyboard
 * users use the title link or the View product button.
 */
export function openListingFromCard(
  e: React.MouseEvent<HTMLDivElement>,
  slug: string,
) {
  if (
    (e.target as HTMLElement).closest(
      "button, a, input, select, textarea, [role='switch']",
    )
  ) {
    return;
  }
  window.open(`/listing/${slug}`, "_blank", "noopener,noreferrer");
}

export function openListing(slug: string) {
  window.open(`/listing/${slug}`, "_blank", "noopener,noreferrer");
}

export function AdminTitle({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div>
        <h1 className="font-serif font-bold text-[22px] md:text-[26px]">{title}</h1>
        {sub && <p className="text-[13px] text-muted">{sub}</p>}
      </div>
      {actions && (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {actions}
        </div>
      )}
    </div>
  );
}

/**
 * Admin timestamp with digits and AM/PM in the active language.
 * The bn-BD locale renders the day period as Latin "AM"/"PM" in
 * most browsers, so the parts are rebuilt by hand: Bengali digits
 * via num(), and পূর্বাহ্ণ / অপরাহ্ণ instead of AM / PM. English
 * keeps AM / PM with Latin digits.
 */
export function formatAdminDateTime(iso: string, lang: Lang): string {
  const parts = new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const period = get("dayPeriod");
  const localPeriod =
    lang === "bn"
      ? /pm/i.test(period)
        ? "অপরাহ্ণ"
        : "পূর্বাহ্ণ"
      : period.toUpperCase();
  const date = `${get("day")} ${get("month")}`;
  const time = `${get("hour")}:${get("minute")} ${localPeriod}`;
  return num(`${date}, ${time}`, lang);
}

/** Admin date (no time) with digits in the active language. */
export function formatAdminDate(iso: string, lang: Lang): string {
  const text = new Date(iso).toLocaleDateString(
    lang === "bn" ? "bn-BD" : "en-GB",
    { day: "numeric", month: "short", year: "numeric" },
  );
  return num(text, lang);
}

/**
 * A failed load is an error with retry, never an empty list. Pages
 * render this instead of their "nothing here" state when the query
 * errored and there is no cached data to show.
 */
export function AdminErrorState({ onRetry }: { onRetry: () => void }) {
  const x = useT2();
  return (
    <Card className="text-center py-10 grid gap-3 justify-items-center">
      <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-bad">
        <Icon n="TriangleAlert" s={24} />
      </span>
      <p className="text-[14px] text-muted">
        {x(
          "তথ্য লোড করা যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।",
          "Could not load the data. Check the connection and try again.",
        )}
      </p>
      <Btn size="sm" v="secondary" icon="RotateCcw" onClick={onRetry}>
        {x("আবার চেষ্টা করুন", "Retry")}
      </Btn>
    </Card>
  );
}

/**
 * Admin switch with a readable OFF state. The shared Switch paints
 * the off track with the pale border colour, which nearly vanishes
 * on a card; here the off track is muted ink at 55% with a ring, so
 * on and off are both obvious at a glance. Same 44px target.
 */
export function AdminSwitch({
  on,
  onChange,
  ariaLabel,
  disabled = false,
}: {
  on: boolean;
  onChange?: (v: boolean) => void;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange?.(!on)}
      className="grid min-w-11 min-h-11 shrink-0 place-items-center cursor-pointer disabled:cursor-not-allowed"
    >
      <span
        className={`flex w-11 h-6 items-center justify-start rounded-full p-0.5 transition-colors ${
          on ? "bg-accent" : "bg-muted/55 ring-1 ring-muted/70"
        }`}
      >
        <span
          className={`block w-5 h-5 shrink-0 rounded-full bg-surface ring-1 ring-ink/30 transition-transform ${
            on ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}

/**
 * Compact stat card: label and icon on one line, value below.
 * Equal height in a grid row: the card fills its cell, the label
 * reserves two lines and the sub line is always rendered (blank
 * when absent), so neighbouring cards line up exactly.
 */
export function AdminStat({
  label,
  value,
  sub,
  icon,
  warn = false,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  icon: string;
  warn?: boolean;
}) {
  const lang = useLang();
  return (
    <div className="h-full bg-surface border border-line rounded-lg px-3 py-2.5 grid gap-0.5 content-start">
      <div className="flex items-start justify-between gap-2 text-muted text-[12px] leading-tight">
        <span className="min-w-0 min-h-[30px]">{label}</span>
        <Icon n={icon} s={15} c="shrink-0 mt-0.5" />
      </div>
      <div
        className={`font-serif font-bold text-[22px] leading-tight tabular-nums ${
          warn ? "text-warn" : ""
        }`}
      >
        {typeof value === "number" ? num(value, lang) : value}
      </div>
      <div className="min-h-[15px] text-[12px] text-muted leading-tight" aria-hidden={!sub}>
        {sub ?? "\u00a0"}
      </div>
    </div>
  );
}
