"use client";

import Link from "next/link";
import { useLang, useT2, num } from "@/lib/i18n";
import { CATEGORIES, LISTINGS } from "@/lib/data";
import { Icon, ListingCard, type L } from "@/components/ui";
import { SectionHead } from "./LandingParts";

export default function LandingCatalog() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const featured: L[] = LISTINGS.filter((l) => l.status === "active").slice(0, 4);

  const sections = CATEGORIES.filter((c) => c.key !== "all");
  const sectionCount = (label: [string, string]) =>
    LISTINGS.filter((l) => l.cat[1] === label[1]).length;

  return (
    <>
      {/* ------------------------- Section-wise books ----------------------- */}
      <section className="container py-12 md:py-16">
        <SectionHead
          eyebrow={x("শ্রেণি অনুযায়ী", "By section")}
          title={x("শ্রেণি ও পরীক্ষা অনুযায়ী বই", "Books by class and exam")}
          sub={x(
            "আপনার শ্রেণি বেছে নিয়ে সরাসরি সেই বিভাগের বিজ্ঞাপন দেখুন।",
            "Pick your class to jump straight into that section.",
          )}
        />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((c) => (
            <Link
              key={c.key}
              href={`/listings?category=${c.key}`}
              className="group bg-surface border border-line rounded-lg p-4 flex items-center gap-3 hover:border-accent transition-colors"
            >
              <span className="w-11 h-11 rounded-lg bg-accent-s text-accent grid place-items-center shrink-0">
                <Icon n="BookMarked" s={22} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[15px] group-hover:text-accent">
                  {x(c.label[0], c.label[1])}
                </div>
                <div className="text-[13px] text-muted">
                  {n(sectionCount(c.label))} {x("টি বিজ্ঞাপন", "listings")}
                </div>
              </div>
              <Icon n="ChevronRight" s={18} c="text-muted" />
            </Link>
          ))}
        </div>
      </section>

      {/* ------------------------- Featured listings ------------------------ */}
      <section className="border-y border-line bg-surface">
        <div className="container py-12 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SectionHead
              eyebrow={x("সাম্প্রতিক", "Recent")}
              title={x("সদ্য পোস্ট করা বই", "Freshly posted books")}
            />
            <Link
              href="/listings"
              className="inline-flex items-center gap-1 text-accent font-semibold text-[14px]"
            >
              {x("সব বিজ্ঞাপন দেখুন", "View all listings")}
              <Icon n="ArrowRight" s={16} />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {featured.map((l) => (
              <ListingCard key={l.id} d={l} href={`/listing/${l.id}`} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
