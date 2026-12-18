"use client";

import { useHomeCopy, type HomeCopy } from "@/lib/home-copy-client";
import { FeatureCard, SectionHead } from "./LandingParts";

const SAFETY_ICONS = ["Users", "HandCoins", "Flag"];

export default function LandingSafety({ copy }: { copy: HomeCopy }) {
  const c = useHomeCopy(copy);

  return (
    <section id="safety" className="border-t border-line bg-surface">
      <div className="container py-10 md:py-14">
        <SectionHead
          eyebrow={c("home_safety_eyebrow")}
          title={c("home_safety_title")}
          sub={c("home_safety_sub")}
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {SAFETY_ICONS.map((icon, i) => (
            <FeatureCard
              key={icon}
              icon={icon}
              title={c(`home_safety_${i + 1}_title`)}
              text={c(`home_safety_${i + 1}_text`)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
