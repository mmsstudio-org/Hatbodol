"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { useHomeCopy, type HomeCopy } from "@/lib/home-copy-client";
import { isModuleOn, useModules } from "@/lib/modules-client";
import { Icon, LinkBtn } from "@/components/ui";

// Chip icons per category key (structural); the labels are the
// database category labels, same rows as the catalogue section.
const CATEGORY_ICONS: Record<string, string> = {
  ssc: "BookOpen",
  hsc: "BookMarked",
  admission: "Target",
  university: "University",
  bcs: "Award",
  fiction: "Library",
};
const PROMO_POINT_ICONS = ["Layers", "BadgePercent", "Truck", "Receipt"];

export default function LandingPromos({ copy }: { copy: HomeCopy }) {
  const x = useT2();
  const c = useHomeCopy(copy);
  const modules = useModules();
  const newBooksOn = isModuleOn(modules, "new_books");
  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      apiGet<{ categories: { key: string; labelBn: string; labelEn: string }[] }>(
        "/api/categories",
      ).then((d) => (Array.isArray(d?.categories) ? d.categories : [])),
  });
  const chips = (Array.isArray(categories) ? categories : []).filter((cat) => cat.key !== "general");

  return (
    <>
      {/* ---------------------------- New books ----------------------------- */}
      <section className="container py-12 md:py-16">
        <div className="rounded-2xl bg-ink text-bg p-6 md:p-10 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="grid gap-3 content-start">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-bg/10 px-3 h-8 text-[12px] font-semibold">
              <Icon n="Sparkles" s={14} />
              {modules === null
                ? c("home_promo_badge_default")
                : newBooksOn
                  ? c("home_promo_badge_live")
                  : c("home_promo_badge_soon")}
            </span>
            <h2 className="font-serif font-bold text-[24px] md:text-[32px] leading-tight">
              {c("home_promo_title")}
            </h2>
            <p className="text-[15px] opacity-80 lg:w-11/12">
              {newBooksOn ? c("home_promo_body_live") : c("home_promo_body_soon")}
            </p>
            {chips.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {chips.map((cat) => (
                  <span
                    key={cat.key}
                    className="inline-flex items-center gap-1.5 rounded-full border border-bg/25 px-3 h-8 text-[13px]"
                  >
                    <Icon n={CATEGORY_ICONS[cat.key] ?? "BookOpen"} s={14} />
                    {x(cat.labelBn, cat.labelEn)}
                  </span>
                ))}
              </div>
            )}
            <div className="pt-2">
              <LinkBtn href="/new-books" icon="BookPlus" size="lg">
                {newBooksOn ? c("home_promo_cta_live") : c("home_promo_cta_soon")}
              </LinkBtn>
            </div>
          </div>
          <div className="grid gap-3 content-start">
            {PROMO_POINT_ICONS.map((icon, i) => (
              <div
                key={icon}
                className="flex items-center gap-3 rounded-lg bg-bg/10 p-3"
              >
                <span className="w-9 h-9 rounded-lg bg-bg/15 grid place-items-center">
                  <Icon n={icon} s={18} />
                </span>
                <span className="text-[14px]">{c(`home_promo_point_${i + 1}`)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------- Support CTA ---------------------------- */}
      <section className="border-t border-line bg-surface">
        <div className="container py-12 grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="font-serif font-bold text-[22px] md:text-[26px]">
              {c("home_support_title")}
            </h2>
            <p className="text-[15px] text-muted mt-1.5 lg:w-4/5">
              {c("home_support_body")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkBtn href="/support" icon="HandCoins" size="lg">
              {c("home_support_button")}
            </LinkBtn>
            <LinkBtn href="/listings" v="secondary" icon="BookOpen" size="lg">
              {c("home_cta_browse")}
            </LinkBtn>
          </div>
        </div>
      </section>
    </>
  );
}
