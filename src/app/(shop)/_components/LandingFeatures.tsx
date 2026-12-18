"use client";

import { useHomeCopy, type HomeCopy } from "@/lib/home-copy-client";
import { FeatureCard, SectionHead } from "./LandingParts";

const FEATURE_ICONS = ["BookOpen", "ShieldCheck", "HandCoins", "MapPin", "Heart", "Sparkles"];

export default function LandingFeatures({ copy }: { copy: HomeCopy }) {
  const c = useHomeCopy(copy);

  return (
    <section id="features" className="container py-10 md:py-14">
      <SectionHead
        eyebrow={c("home_features_eyebrow")}
        title={c("home_features_title")}
        sub={c("home_features_sub")}
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURE_ICONS.map((icon, i) => (
          <FeatureCard
            key={icon}
            icon={icon}
            title={c(`home_feature_${i + 1}_title`)}
            text={c(`home_feature_${i + 1}_text`)}
          />
        ))}
      </div>
    </section>
  );
}
