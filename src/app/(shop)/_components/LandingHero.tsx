"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useLang, useT2, num } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/data";
import { isModuleOn, useModules } from "@/lib/modules-client";
import { Badge, BookCover, Icon, LinkBtn } from "@/components/ui";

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

export default function LandingHero() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const modules = useModules();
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
        { label: ["সক্রিয় বিজ্ঞাপন", "Active listings"], value: stats.activeListings },
        { label: ["শিক্ষার্থী", "Students"], value: stats.students },
        { label: ["এলাকা", "Areas"], value: stats.areas },
        { label: ["সম্পন্ন লেনদেন", "Completed exchanges"], value: stats.completedExchanges },
      ]
    : [];
  const categories = HERO_CATEGORIES.map((h) => ({
    ...h,
    label: CATEGORIES.find((c) => c.key === h.key)?.label ?? [h.key, h.key],
  }));

  return (
    <>
      {/* ------------------------------- Hero ------------------------------- */}
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div className="ledger absolute inset-0 opacity-40" aria-hidden />
        <div className="relative container py-12 md:py-20 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div className="grid gap-5 content-start">
            {modules !== null && (
              <Badge t="acc" icon="Sparkles">
                {newBooksOn
                  ? x("নতুন বইয়ের সেকশন চালু আছে", "New books section is live")
                  : x(
                      "নতুন বইয়ের সেকশন শীঘ্রই আসছে",
                      "Brand-new books section coming soon",
                    )}
              </Badge>
            )}
            <h1 className="font-serif font-bold text-[32px] md:text-[44px] leading-[1.2]">
              {x(
                "পুরনো বই, নতুন হাতে — সাশ্রয়ী দামে",
                "Used books, in new hands — at a fair price",
              )}
            </h1>
            <p className="text-[16px] md:text-[17px] text-muted max-w-xl">
              {x(
                "ময়মনসিংহের ছাত্রছাত্রীদের মধ্যে SSC, HSC, ভর্তি, বিশ্ববিদ্যালয় ও চাকরির প্রস্তুতির বই কেনাবেচার নিরাপদ স্থানীয় বোর্ড। অগ্রিম নয় — সামনে দেখে, নগদে।",
                "A safe local board for students in Mymensingh to buy and sell SSC, HSC, admission, university and job-prep books. No advance — inspect in person and pay cash.",
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <LinkBtn href="/listings" icon="BookOpen" size="lg">
                {x("বই দেখুন", "Browse books")}
              </LinkBtn>
              <LinkBtn href="/post" v="secondary" icon="Plus" size="lg">
                {x("বই পোস্ট করুন", "Post a book")}
              </LinkBtn>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
              {[
                ["ShieldCheck", x("অগ্রিম পেমেন্ট নেই", "No advance payment")],
                ["MapPin", x("আপনার কাছের এলাকা", "Your nearby areas")],
                ["Heart", x("বিনামূল্যে ব্যবহার", "Free to use")],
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
          <div className="relative mx-auto w-full max-w-[420px]">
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
                      <div className="h-28 md:h-32">
                        <BookCover title={x(c.label[0], c.label[1])} />
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="flex items-center gap-1.5 font-semibold text-[14px] min-w-0">
                          <Icon n={c.icon} s={16} c="text-accent shrink-0" />
                          <span className="truncate">
                            {x(c.label[0], c.label[1])}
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
                      <div className="h-28 md:h-32">
                        <BookCover title={x(c.label[0], c.label[1])} />
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <span className="flex items-center gap-1.5 font-semibold text-[14px] min-w-0">
                          <Icon n={c.icon} s={16} c="text-accent shrink-0" />
                          <span className="truncate">
                            {x(c.label[0], c.label[1])}
                          </span>
                        </span>
                        <Icon n="ArrowRight" s={16} c="text-accent shrink-0" />
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-ink text-bg text-[12px] font-medium px-3 h-8 rounded-full shadow-lg whitespace-nowrap">
                <Icon n="Flame" s={14} />
                {x("জনপ্রিয় ৪ ক্যাটাগরি", "4 popular categories")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ Stats ------------------------------- */}
      {(statsLoading || statRows.some((s) => s.value > 0)) && (
        <section className="bg-bg border-b border-line" aria-busy={statsLoading}>
          <div className="container py-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            {statsLoading
              ? [0, 1, 2, 3].map((i) => (
                  <div key={i} className="grid justify-items-center gap-2" aria-hidden>
                    <div className="h-9 w-16 skeleton-shimmer rounded bg-line" />
                    <div className="h-4 w-24 skeleton-shimmer rounded bg-line" />
                  </div>
                ))
              : statRows.map((s) => (
                  <div key={s.label[1]} className="text-center">
                    <div className="font-serif font-bold text-[28px] md:text-[34px] text-accent">
                      {n(s.value)}
                    </div>
                    <div className="text-[13px] text-muted">
                      {x(s.label[0], s.label[1])}
                    </div>
                  </div>
                ))}
          </div>
        </section>
      )}
    </>
  );
}
