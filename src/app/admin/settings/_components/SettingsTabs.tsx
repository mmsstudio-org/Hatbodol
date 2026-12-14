"use client";

// HatBodol — the three Site Settings tabs (Site Info / Texts /
// Technical). Only pages the caller's permission opens are shown:
// basic sees Site Info + Texts, technical sees Technical.
// Switching away with unsaved edits asks first, so a half-typed
// card is never lost by a tab tap.

import Link from "next/link";
import { Icon } from "@/components/ui";
import {
  visibleSettingsPages,
  type SettingsPageId,
} from "@/lib/settings-pages";

export default function SettingsTabs({
  x,
  page,
  access,
  isDirty,
}: {
  x: (bn: string, en: string) => string;
  page: SettingsPageId;
  access: { basic: boolean; technical: boolean };
  isDirty: boolean;
}) {
  const tabs = visibleSettingsPages(access);
  if (tabs.length < 2) return null;
  return (
    <nav
      aria-label={x("সেটিংস পাতা", "Settings pages")}
      className="mb-3 flex flex-wrap gap-1.5"
    >
      {tabs.map((tab) => {
        const active = tab.id === page;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            onClick={(event) => {
              if (active || !isDirty) return;
              const leave = window.confirm(
                x(
                  "এই পাতায় সংরক্ষণ না করা পরিবর্তন আছে। অন্য পাতায় গেলে সেগুলো হারিয়ে যাবে। তবুও যাবেন?",
                  "This page has unsaved changes. Leaving will lose them. Leave anyway?",
                ),
              );
              if (!leave) event.preventDefault();
            }}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13.5px] ${
              active
                ? "border-accent bg-accent font-semibold text-accent-c"
                : "border-line bg-surface font-medium hover:border-accent"
            }`}
          >
            <Icon n={tab.icon} s={15} />
            {x(tab.titleBn, tab.titleEn)}
            {active && isDirty && (
              <span
                aria-label={x("সংরক্ষণ হয়নি", "Unsaved changes")}
                className="h-2 w-2 rounded-full bg-current opacity-80"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
