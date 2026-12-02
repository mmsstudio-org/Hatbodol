"use client";

import Link from "next/link";
import { useLang, useT2, num } from "@/lib/i18n";
import {
  CATEGORIES,
  COMPANY,
  LISTINGS,
  NEW_BOOK_SECTIONS,
  SITE_STATS,
} from "@/lib/data";
import {
  Badge,
  Icon,
  LinkBtn,
  ListingCard,
  type L,
} from "@/components/ui";
import SiteFooter from "@/components/site/SiteFooter";

/* ------------------------------------------------------------------ */

function SectionHead({
  eyebrow,
  title,
  sub,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="max-w-2xl">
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

function FeatureCard({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-2 content-start">
      <span className="w-11 h-11 rounded-lg bg-accent-s text-accent grid place-items-center">
        <Icon n={icon} s={22} />
      </span>
      <div className="font-semibold text-[15px]">{title}</div>
      <p className="text-[14px] text-muted leading-snug">{text}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export default function LandingClient() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const featured: L[] = LISTINGS.filter((l) => l.status === "active").slice(0, 4);

  const sections = CATEGORIES.filter((c) => c.key !== "all");
  const sectionCount = (label: [string, string]) =>
    LISTINGS.filter((l) => l.cat[1] === label[1]).length;

  const features: { icon: string; title: [string, string]; text: [string, string] }[] = [
    {
      icon: "BookOpen",
      title: ["পুরনো বই কেনাবেচা", "Buy & sell used books"],
      text: [
        "SSC থেকে বিশ্ববিদ্যালয় — সব শ্রেণির পুরনো বই আপনার কাছের শিক্ষার্থীদের কাছে।",
        "From SSC to university — used books from students near you.",
      ],
    },
    {
      icon: "ShieldCheck",
      title: ["যাচাইকৃত বিক্রেতা", "Verified sellers"],
      text: [
        "গুগল, ফোন ও আইডি যাচাই (স্তর ০–২) — বিশ্বাসযোগ্য বিক্রেতার সাথে লেনদেন।",
        "Google, phone and ID verification (L0–L2) for trusted deals.",
      ],
    },
    {
      icon: "HandCoins",
      title: ["অগ্রিম পেমেন্ট নেই", "No advance payment"],
      text: [
        "সামনে দেখে, নগদে দিন। জালিয়াতি এড়াতে কখনোই অগ্রিম নয়।",
        "Inspect in person and pay cash. Never pay in advance.",
      ],
    },
    {
      icon: "MapPin",
      title: ["কাছাকাছি এলাকা", "Nearby areas"],
      text: [
        "কাচিঝুলি, গাঙ্গিনারপাড়, বাউ ক্যাম্পাস — আপনার কাছের এলাকার বই খুঁজুন।",
        "Find books in Kachijhuli, Ganginarpar, BAU Campus and more.",
      ],
    },
    {
      icon: "Heart",
      title: ["সম্পূর্ণ বিনামূল্যে", "Free to use"],
      text: [
        "কোনো কমিশন বা লিস্টিং ফি নেই; শিক্ষার্থীদের অনুদানে চলে।",
        "No commission or listing fee; supported by student donations.",
      ],
    },
    {
      icon: "Sparkles",
      title: ["আরও আসছে", "More coming"],
      text: [
        "নতুন বই, বই বিনিময়, ফ্রি দিচ্ছি ও মেস সিট — শীঘ্রই।",
        "New books, book swap, giveaways and mess seats — soon.",
      ],
    },
  ];

  const steps: { icon: string; title: [string, string]; text: [string, string] }[] = [
    {
      icon: "Search",
      title: ["খুঁজুন", "Search"],
      text: [
        "শ্রেণি, দাম ও এলাকা অনুযায়ী পুরনো বই খুঁজুন।",
        "Find used books by class, price and area.",
      ],
    },
    {
      icon: "Send",
      title: ["প্রস্তাব পাঠান", "Send a proposal"],
      text: [
        "দাম ও দেখা করার জায়গা ঠিক করে প্রস্তাব দিন।",
        "Set your price and a meetup point.",
      ],
    },
    {
      icon: "Handshake",
      title: ["দেখা করুন", "Meet up"],
      text: [
        "জনসমাগমের জায়গায় বই ভালোভাবে দেখে নিন।",
        "Inspect the book in a public place.",
      ],
    },
    {
      icon: "HandCoins",
      title: ["নগদে দিন", "Pay cash"],
      text: [
        "বই পছন্দ হলে নগদে দাম দিন; কোনো কমিশন নেই।",
        "Pay in cash once you like it. No commission.",
      ],
    },
  ];

  const summary: [string, string][] = [
    ["ময়মনসিংহকেন্দ্রিক স্থানীয় বোর্ড।", "Mymensingh-focused local board."],
    ["অলাভজনক, স্বেচ্ছাসেবী পরিচালিত।", "Non-profit and volunteer-run."],
    ["কোনো কমিশন বা অগ্রিম নেই।", "No commission and no advance payment."],
    ["৩ স্তরের যাচাই ও রিপোর্ট ব্যবস্থা।", "3-level verification and reporting."],
  ];

  const safety: { icon: string; title: [string, string]; text: [string, string] }[] = [
    {
      icon: "Users",
      title: ["জনসমাগমে দেখা করুন", "Meet in a public place"],
      text: [
        "লাইব্রেরি, ক্যাম্পাস গেট বা টাউন হলের মতো ভিড়ের জায়গায় দেখা করুন।",
        "Meet at a library, campus gate or town hall — never alone.",
      ],
    },
    {
      icon: "HandCoins",
      title: ["অগ্রিম টাকা দেবেন না", "Never pay in advance"],
      text: [
        "বই হাতে পেয়ে, দেখে নিয়ে তারপর নগদে দাম দিন।",
        "Pay only after you have the book in hand.",
      ],
    },
    {
      icon: "Flag",
      title: ["সমস্যা হলে রিপোর্ট করুন", "Report any problem"],
      text: [
        "প্রতারণা বা সন্দেহ হলে বিজ্ঞাপনটি রিপোর্ট করুন — ব্যবস্থা নেওয়া হবে।",
        "Report suspicious listings and we will take action.",
      ],
    },
  ];

  return (
    <div>
      {/* ------------------------------- Hero ------------------------------- */}
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div className="ledger absolute inset-0 opacity-40" aria-hidden />
        <div className="relative max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-20 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-center">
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

          {/* Featured listing preview */}
          <div className="relative mx-auto w-full max-w-[420px]">
            <div className="absolute -inset-3 rounded-2xl bg-accent-s/60 blur-2xl" aria-hidden />
            <div className="relative grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                {featured.slice(0, 2).map((l) => (
                  <ListingCard key={l.id} d={l} href={`/listing/${l.id}`} />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {featured.slice(2, 4).map((l) => (
                  <ListingCard key={l.id} d={l} href={`/listing/${l.id}`} />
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
        <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-4">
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

      {/* ---------------------------- What we do ---------------------------- */}
      <section id="features" className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
        <SectionHead
          eyebrow={x("আমরা যা দিচ্ছি", "What we provide")}
          title={x("এক জায়গায় সব সুবিধা", "Everything in one place")}
          sub={x(
            "স্থানীয় ছাত্রছাত্রীদের জন্য সহজ, নিরাপদ ও সাশ্রয়ী বই কেনাবেচা।",
            "Easy, safe and affordable book trading built for local students.",
          )}
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <FeatureCard
              key={f.title[1]}
              icon={f.icon}
              title={x(f.title[0], f.title[1])}
              text={x(f.text[0], f.text[1])}
            />
          ))}
        </div>
      </section>

      {/* --------------------------- How it works --------------------------- */}
      <section id="how" className="border-y border-line bg-surface">
        <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
          <SectionHead
            eyebrow={x("কীভাবে কাজ করে", "How it works")}
            title={x("চার ধাপে বই হাতবদল", "Trade a book in four steps")}
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <div
                key={s.title[1]}
                className="relative bg-bg border border-line rounded-lg p-4 grid gap-2 content-start"
              >
                <span className="absolute top-3 right-3 font-serif font-bold text-[28px] text-line leading-none">
                  {n(i + 1)}
                </span>
                <span className="w-11 h-11 rounded-full bg-accent text-accent-c grid place-items-center">
                  <Icon n={s.icon} s={22} />
                </span>
                <div className="font-semibold text-[15px]">
                  {x(s.title[0], s.title[1])}
                </div>
                <p className="text-[14px] text-muted leading-snug">
                  {x(s.text[0], s.text[1])}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------- Section-wise books ----------------------- */}
      <section className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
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
        <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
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

      {/* ------------------------------ About ------------------------------- */}
      <section id="about" className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-start">
          <div>
            <SectionHead
              eyebrow={x("আমাদের সম্পর্কে", "About us")}
              title={x("হাতবদল কী?", "What is HatBodol?")}
            />
            <p className="text-[16px] text-muted mt-4 leading-relaxed">
              {x(COMPANY.about[0], COMPANY.about[1])}
            </p>
            <div className="mt-4 bg-accent-s rounded-lg p-4 flex gap-3">
              <Icon n="Target" c="text-accent shrink-0 mt-0.5" />
              <p className="text-[15px]">
                <span className="font-semibold">
                  {x("আমাদের লক্ষ্য:", "Our mission:")}
                </span>{" "}
                {x(COMPANY.mission[0], COMPANY.mission[1])}
              </p>
            </div>
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {summary.map(([bn, en]) => (
                <li key={en} className="flex items-start gap-2 text-[14px]">
                  <Icon n="CircleCheck" s={17} c="text-accent shrink-0 mt-0.5" />
                  {x(bn, en)}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-surface border border-line rounded-lg p-5 grid gap-3 content-start">
            <div className="flex items-center gap-2 font-semibold">
              <Icon n="Info" s={18} c="text-accent" />
              {x("আমাদের তথ্য", "Our information")}
            </div>
            {(
              [
                ["Building2", x("প্রতিষ্ঠান", "Organisation"), x("হাতবদল", "HatBodol")],
                ["MapPinned", x("কেন্দ্র", "Base"), x(COMPANY.city[0], COMPANY.city[1])],
                [
                  "Users",
                  x("সম্প্রদায়", "Community"),
                  `${n(1284)} ${x("শিক্ষার্থী", "students")}`,
                ],
                ["MapPin", x("এলাকা", "Areas"), `${n(7)} ${x("টি", "areas")}`],
                ["Mail", x("যোগাযোগ", "Contact"), COMPANY.email],
                ["HandCoins", x("মডেল", "Model"), x("অলাভজনক · অনুদানভিত্তিক", "Non-profit · donation based")],
              ] as const
            ).map(([ic, label, value]) => (
              <div
                key={label}
                className="flex items-center gap-3 py-2 border-b border-dashed border-line last:border-0"
              >
                <Icon n={ic} s={17} c="text-accent shrink-0" />
                <span className="text-[13px] text-muted w-24 shrink-0">
                  {label}
                </span>
                <span className="text-[14px] font-medium min-w-0 truncate">
                  {value}
                </span>
              </div>
            ))}
            <LinkBtn href="/support" v="secondary" icon="HandCoins" full>
              {x("সহায়তা করুন", "Support HatBodol")}
            </LinkBtn>
          </div>
        </div>
      </section>

      {/* ------------------------------ Safety ------------------------------ */}
      <section id="safety" className="border-t border-line bg-surface">
        <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
          <SectionHead
            eyebrow={x("নিরাপত্তা", "Trust & safety")}
            title={x("নিরাপদে লেনদেন করুন", "Deal safely")}
            sub={x(
              "সব লেনদেন ব্যবহারকারীর মধ্যে সরাসরি, তাই কয়েকটি নিয়ম মনে রাখুন।",
              "Every deal happens directly between users — keep these rules in mind.",
            )}
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {safety.map((s) => (
              <FeatureCard
                key={s.title[1]}
                icon={s.icon}
                title={x(s.title[0], s.title[1])}
                text={x(s.text[0], s.text[1])}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------- New books ----------------------------- */}
      <section className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="rounded-2xl bg-ink text-bg p-6 md:p-10 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="grid gap-3 content-start">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 h-8 text-[12px] font-semibold">
              <Icon n="Sparkles" s={14} />
              {x("শীঘ্রই আসছে", "Coming soon")}
            </span>
            <h2 className="font-serif font-bold text-[24px] md:text-[32px] leading-tight">
              {x(
                "নতুন ও অরিজিনাল বই, শ্রেণি অনুযায়ী",
                "Brand-new, original books — by section",
              )}
            </h2>
            <p className="text-[15px] opacity-80 max-w-xl">
              {x(
                "ভবিষ্যতে আমরা নতুন বইও সরবরাহ করব। SSC, HSC, ভর্তি, বিশ্ববিদ্যালয় ও চাকরির প্রস্তুতির জন্য শ্রেণিভিত্তিক নতুন বইয়ের সেকশন প্রস্তুত হচ্ছে।",
                "In the future we will also supply new books. Section-wise new book shelves for SSC, HSC, admission, university and job prep are being prepared.",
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
                {x("নতুন বইয়ের বিস্তারিত", "See new books plan")}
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
        <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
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

      <SiteFooter />
    </div>
  );
}
