"use client";

import { useLang, useT2, num } from "@/lib/i18n";
import { LISTINGS, SITE_STATS } from "@/lib/data";
import { Badge, Icon, LinkBtn, ListingCard, type L } from "@/components/ui";

export default function LandingHero() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const featured: L[] = LISTINGS.filter((l) => l.status === "active").slice(0, 4);

  return (
    <>
      {/* ------------------------------- Hero ------------------------------- */}
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div className="ledger absolute inset-0 opacity-40" aria-hidden />
        <div className="relative container py-12 md:py-20 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div className="grid gap-5 content-start">
            <Badge t="acc" icon="Sparkles">
              {x(
                "নতুন বইয়ের সেকশন শীঘ্রই আসছে",
                "Brand-new books section coming soon",
              )}
            </Badge>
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

          {/* Featured listing preview: static hero books, no price
              (Batch 2 Step 8), each floating up and down on a
              staggered delay so they drift out of phase. */}
          <div className="relative mx-auto w-full max-w-[420px]">
            <div className="absolute -inset-3 rounded-2xl bg-accent-s/60 blur-2xl" aria-hidden />
            <div className="relative grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                {featured.slice(0, 2).map((l, i) => (
                  <div
                    key={l.id}
                    className="hero-float"
                    style={{ animationDelay: `${i * 0.7}s` }}
                  >
                    <ListingCard d={l} href={`/listing/${l.id}`} hidePrice />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {featured.slice(2, 4).map((l, i) => (
                  <div
                    key={l.id}
                    className="hero-float"
                    style={{ animationDelay: `${(i + 2) * 0.7}s` }}
                  >
                    <ListingCard d={l} href={`/listing/${l.id}`} hidePrice />
                  </div>
                ))}
              </div>
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-ink text-bg text-[12px] font-medium px-3 h-8 rounded-full shadow-lg whitespace-nowrap">
                <Icon n="Flame" s={14} />
                {x("এখনই পাওয়া যাচ্ছে", "Available right now")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ Stats ------------------------------- */}
      <section className="bg-bg border-b border-line">
        <div className="container py-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          {SITE_STATS.map((s) => (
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
    </>
  );
}
