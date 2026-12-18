// HatBadal: my listings tabs: active, reserved, sold, review,
// assumed-sold / expired. Local tab bar (not the shared Tabs) so the
// counts are readable pills and no stray horizontal scrollbar shows
// under the tabs; on narrow screens it scrolls without a visible bar.

"use client";

import { useLang, useT2, num } from "@/lib/i18n";

export default function MyListingsTabs({
  tab,
  onChange,
  counts,
}: {
  tab: number;
  onChange: (i: number) => void;
  counts: number[];
}) {
  const x = useT2();
  const lang = useLang();
  const items = [
    x("সক্রিয়", "Active"),
    x("রিজার্ভড", "Reserved"),
    x("বিক্রি হয়েছে", "Sold"),
    x("পর্যালোচনায়", "In review"),
    x("বন্ধ / মেয়াদ শেষ", "Closed / Expired"),
  ];
  return (
    <div
      className="flex border-b border-line overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="tablist"
    >
      {items.map((label, i) => (
        <button
          key={label}
          type="button"
          role="tab"
          aria-selected={tab === i}
          onClick={() => onChange(i)}
          className={`h-11 px-3 sm:px-4 text-[15px] font-medium whitespace-nowrap border-b-2 -mb-px cursor-pointer inline-flex items-center gap-1.5 ${
            tab === i
              ? "border-accent text-accent"
              : "border-transparent text-muted hover:text-ink"
          }`}
        >
          {label}
          <span
            className={`min-w-6 h-6 px-1.5 rounded-full grid place-items-center text-[13px] font-bold ${
              tab === i ? "bg-accent-s text-accent" : "bg-surface2 text-ink"
            }`}
          >
            {num(counts[i] ?? 0, lang)}
          </span>
        </button>
      ))}
    </div>
  );
}
