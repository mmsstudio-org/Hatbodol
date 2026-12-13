"use client";

import { Icon } from "@/components/ui";

export function SectionHead({
  eyebrow,
  title,
  sub,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="lg:w-3/5">
      {eyebrow && (
        <div className="text-[13px] font-semibold uppercase tracking-wide text-accent mb-1.5">
          {eyebrow}
        </div>
      )}
      <h2 className="font-serif font-bold text-[24px] md:text-[30px] leading-tight">
        {title}
      </h2>
      {sub && <p className="text-[15px] text-muted mt-1.5">{sub}</p>}
    </div>
  );
}

export function FeatureCard({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="bg-surface border border-line rounded-lg p-5 grid gap-2 content-start h-full">
      <span className="w-11 h-11 rounded-lg bg-accent-s text-accent grid place-items-center">
        <Icon n={icon} s={22} />
      </span>
      <div className="font-semibold text-[15px]">{title}</div>
      <p className="text-[14px] text-muted leading-snug">{text}</p>
    </div>
  );
}
