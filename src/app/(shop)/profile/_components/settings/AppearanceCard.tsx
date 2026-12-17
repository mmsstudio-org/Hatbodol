"use client";

// HatBadal — profile settings card. Split out of
// SettingsSections.tsx; behaviour unchanged.

import { useLang, useSetLang, useT2 } from "@/lib/i18n";
import { Segmented, ThemeSwitcher } from "@/components/ui";
import { cardClass } from "./settings-shared";

/* ---------- Language and theme ---------- */

export function AppearanceCard() {
  const x = useT2();
  const lang = useLang();
  const setLang = useSetLang();
  return (
    <section className={cardClass} aria-labelledby="settings-appearance">
      <h3 id="settings-appearance" className="font-bold">
        {x("ভাষা ও থিম", "Language and theme")}
      </h3>
      <div className="grid gap-2">
        <span className="text-[13px] font-semibold text-muted">
          {x("ভাষা", "Language")}
        </span>
        <Segmented
          items={[x("বাংলা", "Bengali"), "English"]}
          active={lang === "bn" ? 0 : 1}
          onChange={(i) => setLang(i === 0 ? "bn" : "en")}
        />
      </div>
      <div className="grid gap-2">
        <span className="text-[13px] font-semibold text-muted">
          {x("থিম", "Theme")}
        </span>
        <ThemeSwitcher full />
      </div>
    </section>
  );
}
