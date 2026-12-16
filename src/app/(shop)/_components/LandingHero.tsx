"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useLang, useT2, num } from "@/lib/i18n";
import { useHomeCopy, type HomeCopy } from "@/lib/home-copy-client";
import { isModuleOn, useModules } from "@/lib/modules-client";
import { Badge, BookCover, Icon, LinkBtn } from "@/components/ui";
import { ImageFrame } from "@/components/FramedImage";

// The four hot categories shown as floating cards in the hero.
// Each card links to the listings feed filtered by that category
// (a category filter, never a book search). Keys match the seeded
// categories in prisma/seed.ts.
const HERO_CATEGORIES: { key: string; icon: string }[] = [
  { key: "hsc", icon: "BookMarked" },
  { key: "university", icon: "Library" },
  { key: "bcs", icon: "Award" },
  { key: "fiction", icon: "BookOpen" },
];

export default function LandingHero({ copy }: { copy: HomeCopy }) {
  const x = useT2();
  const c = useHomeCopy(copy);
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const modules = useModules();
  const { data: siteInfo } = useQuery({
    queryKey: ["site-info"],
    queryFn: () =>
      apiGet<{ showHomeStats?: boolean }>("/api/site-info").catch(() => null),
  });
  const showStats = siteInfo?.showHomeStats !== false;
  const newBooksOn = isModuleOn(modules, "new_books");
  const { data: stats, isPending: statsLoading } = useQuery({
    queryKey: ["home-stats"],
    queryFn: () =>
      apiGet<{
        activeListings: number;
        students: number;
        areas: number;
        completedExchanges: number;
      }>("/api/home-stats"),
  });
  const statRows = stats
    ? [
        { label: c("home_stat_listings"), value: stats.activeListings },
        { label: c("home_stat_students"), value: stats.students },
        { label: c("home_stat_areas"), value: stats.areas },
        { label: c("home_stat_exchanges"), value: stats.completedExchanges },
      ]
    : [];
  // Hero category labels come from the database categories, the
  // same rows the catalogue section below renders.
  const { data: categoryRows } = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      apiGet<{ categories: { key: string; labelBn: string; labelEn: string }[] }>(
        "/api/categories",
      ).then((d) => (Array.isArray(d?.categories) ? d.categories : [])),
  });
  const categories = HERO_CATEGORIES.map((h) => {
    const row = categoryRows?.find((r) => r.key === h.key);
    return { ...h, label: row ? x(row.labelBn, row.labelEn) : null };
  });

  return (
    <>
      {/* ------------------------------- Hero ------------------------------- */}
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div className="relative container py-8 md:py-12 grid gap-6 lg:gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-center">
          <div className="grid gap-5 content-start min-w-0">
            {modules !== null && (
              <Badge t="acc" icon="Sparkles">
                {newBooksOn ? c("home_hero_badge_live") : c("home_hero_badge_soon")}
              </Badge>
            )}
            <h1 className="font-serif font-bold text-[32px] md:text-[44px] leading-[1.2]">
{c("home_hero_headline")}
            </h1>
            <p className="text-[16px] md:text-[17px] text-muted lg:w-11/12">
{c("home_hero_sub")}
            </p>
            <div className="flex flex-wrap gap-2">
              <LinkBtn href="/listings" icon="BookOpen" size="lg">
                {c("home_cta_browse")}
              </LinkBtn>
              <LinkBtn href="/post" v="secondary" icon="Plus" size="lg">
                {c("home_cta_post")}
              </LinkBtn>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
              {[
                ["ShieldCheck", c("home_hero_trust_1")],
                ["MapPin", c("home_hero_trust_2")],
                ["Heart", c("home_hero_trust_3")],
              ].map(([ic, label]) => (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <Icon n={ic} s={15} c="text-accent" />
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* Category cards: design only, no price. Each card floats
              up and down on a staggered delay so they drift out of
              phase, and links to the listings feed for that
              category. */}
          <div className="relative mx-auto w-full min-w-0 sm:w-3/4 lg:w-full">
            <div className="absolute -inset-3 rounded-2xl bg-accent-s/60 blur-2xl" aria-hidden />
            <div className="relative grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                {categories.slice(0, 2).map((c, i) => (
                  <div
                    key={c.key}
                    className="hero-float"
                    style={{ animationDelay: `${i * 0.7}s` }}
                  >
                    <Link
                      href={`/listings?category=${c.key}`}
                      className="block bg-surface border border-line rounded-lg overflow-hidden hover:border-accent transition-colors"
                    >
                      <ImageFrame>
                        <BookCover title={c.label ?? ""} />
                      </ImageFrame>
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="flex items-center gap-1.5 font-semibold text-[14px] min-w-0">
                          <Icon n={c.icon} s={16} c="text-accent shrink-0" />
                          <span className="truncate">
                            {c.label ?? (
                              <span className="block h-4 w-20 skeleton-shimmer rounded bg-line" aria-hidden />
                            )}
                          </span>
                        </span>
                        <Icon n="ArrowRight" s={16} c="text-accent shrink-0" />
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {categories.slice(2, 4).map((c, i) => (
                  <div
                    key={c.key}
                    className="hero-float"
                    style={{ animationDelay: `${(i + 2) * 0.7}s` }}
                  >
                    <Link
                      href={`/listings?category=${c.key}`}
                      className="block bg-surface border border-line rounded-lg overflow-hidden hover:border-accent transition-colors"
                    >
                      <ImageFrame>
                        <BookCover title={c.label ?? ""} />
                      </ImageFrame>
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="flex items-center gap-1.5 font-semibold text-[14px] min-w-0">
                          <Icon n={c.icon} s={16} c="text-accent shrink-0" />
                          <span className="truncate">
                            {c.label ?? (
                              <span className="block h-4 w-20 skeleton-shimmer rounded bg-line" aria-hidden />
                            )}
                          </span>
                        </span>
                        <Icon n="ArrowRight" s={16} c="text-accent shrink-0" />
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
              <div className="mt-1 flex items-center justify-center gap-1.5 bg-black text-white text-[13px] font-semibold px-3 h-9 rounded-full shadow-lg max-w-full text-center w-fit mx-auto">
                <Icon n="Flame" s={14} />
                {c("home_hero_popular")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ Stats ------------------------------- */}
      {showStats && (statsLoading || statRows.some((s) => s.value > 0)) && (
        <section className="bg-bg border-b border-line" aria-busy={statsLoading}>
          <div className="container py-6 grid grid-cols-2 md:grid-cols-4">
            {statsLoading
              ? [0, 1, 2, 3].map((i) => (
                  <div key={i} className="grid justify-items-center gap-2" aria-hidden>
                    <div className="h-9 w-16 skeleton-shimmer rounded bg-line" />
                    <div className="h-4 w-24 skeleton-shimmer rounded bg-line" />
                  </div>
                ))
              : statRows.map((s) => (
                  <div key={s.label} className="text-center px-3 py-2 border-line odd:border-r md:border-r md:last:border-r-0">
                    <div className="font-serif font-bold text-[28px] md:text-[34px] text-accent">
                      {n(s.value)}
                    </div>
                    <div className="text-[13px] text-muted">{s.label}</div>
                  </div>
                ))}
          </div>
        </section>
      )}
    </>
  );
}
