"use client";

import { useLang, num } from "@/lib/i18n";
import { useHomeCopy, type HomeCopy } from "@/lib/home-copy-client";
import { Icon } from "@/components/ui";
import { SectionHead } from "./LandingParts";

const STEP_ICONS = ["Search", "Send", "Handshake", "HandCoins"];

export default function LandingHow({ copy }: { copy: HomeCopy }) {
  const c = useHomeCopy(copy);
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  return (
    <section id="how" className="border-y border-line bg-surface">
      <div className="container py-10 md:py-14">
        <SectionHead eyebrow={c("home_how_eyebrow")} title={c("home_how_title")} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEP_ICONS.map((icon, i) => (
            <div
              key={icon}
              className="relative bg-bg border border-line rounded-lg p-5 grid gap-2 content-start h-full"
            >
              <span className="absolute top-3 right-3 font-serif font-bold text-[28px] text-line leading-none">
                {n(i + 1)}
              </span>
              <span className="w-11 h-11 rounded-full bg-accent text-accent-c grid place-items-center">
                <Icon n={icon} s={22} />
              </span>
              <div className="font-semibold text-[15px]">{c(`home_how_${i + 1}_title`)}</div>
              <p className="text-[14px] text-muted leading-snug">{c(`home_how_${i + 1}_text`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
