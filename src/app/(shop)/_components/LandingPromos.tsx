"use client";

import { useT2 } from "@/lib/i18n";
import { NEW_BOOK_SECTIONS } from "@/lib/data";
import { isModuleOn, useModules } from "@/lib/modules-client";
import { Icon, LinkBtn } from "@/components/ui";

export default function LandingPromos() {
  const x = useT2();
  const modules = useModules();
  const newBooksOn = isModuleOn(modules, "new_books");

  return (
    <>
      {/* ---------------------------- New books ----------------------------- */}
      <section className="container py-12 md:py-16">
        <div className="rounded-2xl bg-ink text-bg p-6 md:p-10 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="grid gap-3 content-start">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 h-8 text-[12px] font-semibold">
              <Icon n="Sparkles" s={14} />
              {modules === null
                ? x("নতুন বই", "New books")
                : newBooksOn
                  ? x("এখন চালু আছে", "Now live")
                  : x("শীঘ্রই আসছে", "Coming soon")}
            </span>
            <h2 className="font-serif font-bold text-[24px] md:text-[32px] leading-tight">
              {x(
                "নতুন ও অরিজিনাল বই, শ্রেণি অনুযায়ী",
                "Brand-new, original books — by section",
              )}
            </h2>
            <p className="text-[15px] opacity-80 max-w-xl">
              {x(
                newBooksOn
                  ? "SSC, HSC, ভর্তি, বিশ্ববিদ্যালয় ও চাকরির প্রস্তুতির জন্য শ্রেণিভিত্তিক নতুন বইয়ের সেকশন এখন চালু আছে।"
                  : "ভবিষ্যতে আমরা নতুন বইও সরবরাহ করব। SSC, HSC, ভর্তি, বিশ্ববিদ্যালয় ও চাকরির প্রস্তুতির জন্য শ্রেণিভিত্তিক নতুন বইয়ের সেকশন প্রস্তুত হচ্ছে।",
                newBooksOn
                  ? "Section-wise new book shelves for SSC, HSC, admission, university and job prep are now live."
                  : "In the future we will also supply new books. Section-wise new book shelves for SSC, HSC, admission, university and job prep are being prepared.",
              )}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {NEW_BOOK_SECTIONS.map((s) => (
                <span
                  key={s.key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3 h-8 text-[13px]"
                >
                  <Icon n={s.icon} s={14} />
                  {x(s.label[0], s.label[1])}
                </span>
              ))}
            </div>
            <div className="pt-2">
              <LinkBtn href="/new-books" icon="BookPlus" size="lg">
                {newBooksOn
                  ? x("নতুন বই দেখুন", "Browse new books")
                  : x("নতুন বইয়ের বিস্তারিত", "See new books plan")}
              </LinkBtn>
            </div>
          </div>
          <div className="grid gap-3 content-start">
            {[
              ["Layers", x("শ্রেণিভিত্তিক সেকশন", "Section-wise shelves")],
              ["BadgePercent", x("নতুন দামে ছাড়", "Discounts on new titles")],
              ["Truck", x("কাছাকাছি ডেলিভারি (পরিকল্পিত)", "Nearby delivery (planned)")],
              ["Receipt", x("অর্ডার ও স্টক ম্যানেজমেন্ট", "Orders & stock management")],
            ].map(([ic, label]) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-lg bg-white/10 p-3"
              >
                <span className="w-9 h-9 rounded-lg bg-white/15 grid place-items-center">
                  <Icon n={ic} s={18} />
                </span>
                <span className="text-[14px]">{label}</span>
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
              {x(
                "হাতবদল চালু রাখতে সাহায্য করুন",
                "Help keep HatBodol running",
              )}
            </h2>
            <p className="text-[15px] text-muted mt-1.5 max-w-2xl">
              {x(
                "সার্ভার, এসএমএস ওটিপি ও ডোমেইনের খরচ ছাত্রছাত্রীদের অনুদানে চলে। কোনো বিজ্ঞাপন বা কমিশন নেই।",
                "Server, SMS OTP and domain costs are covered by student donations. No ads and no commission.",
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkBtn href="/support" icon="HandCoins" size="lg">
              {x("সহায়তা করুন", "Support us")}
            </LinkBtn>
            <LinkBtn href="/listings" v="secondary" icon="BookOpen" size="lg">
              {x("বই দেখুন", "Browse books")}
            </LinkBtn>
          </div>
        </div>
      </section>
    </>
  );
}
