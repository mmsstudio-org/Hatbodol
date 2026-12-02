"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang, useT2, num } from "@/lib/i18n";
import { NEW_BOOKS, NEW_BOOK_SECTIONS } from "@/lib/data";
import { Badge, Btn, Icon, LinkBtn } from "@/components/ui";
import SiteFooter from "@/components/site/SiteFooter";

export default function NewBooksClient() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const [contact, setContact] = useState("");
  const [sections, setSections] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const toggle = (key: string) =>
    setSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  const stockFor = (key: string) =>
    NEW_BOOKS.filter((b) => b.section === key).reduce((a, b) => a + b.stock, 0);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div className="ledger absolute inset-0 opacity-40" aria-hidden />
        <div className="relative max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="grid gap-4 content-start">
            <Badge t="acc" icon="Sparkles">
              {x("শীঘ্রই আসছে", "Coming soon")}
            </Badge>
            <h1 className="font-serif font-bold text-[30px] md:text-[40px] leading-tight">
              {x("নতুন ও অরিজিনাল বই", "Brand-new, original books")}
            </h1>
            <p className="text-[16px] text-muted max-w-xl">
              {x(
                "ভবিষ্যতে আমরা সরাসরি নতুন বই সরবরাহ করব — শ্রেণি ও পরীক্ষা অনুযায়ী সাজানো। নিচে থাকা সেকশন থেকে আপনি কোন ধরনের বই চান জানান, দাম ও চাহিদা অনুযায়ী আমরা সাজাব।",
                "In the future we will supply brand-new books directly — organised by class and exam. Tell us which sections you need and we will stock them based on demand.",
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <LinkBtn href="#notify" icon="BellRing" size="lg">
                {x("আগ্রহ জানান", "Register interest")}
              </LinkBtn>
              <LinkBtn href="/listings" v="secondary" icon="BookOpen" size="lg">
                {x("আপাতত পুরনো বই দেখুন", "Browse used books for now")}
              </LinkBtn>
            </div>
          </div>

          <div className="grid gap-3 content-start">
            {[
              ["Layers", x("শ্রেণিভিত্তিক সেকশন", "Section-wise shelves")],
              ["BadgePercent", x("নতুন দামে ছাড়", "Discounts on new titles")],
              ["Package", x("স্টক ও স্টক আউট ট্র্যাকিং", "Stock & sold-out tracking")],
              ["Truck", x("কাছাকাছি ডেলিভারি (পরিকল্পিত)", "Nearby delivery (planned)")],
            ].map(([ic, label]) => (
              <div
                key={label}
                className="bg-bg border border-line rounded-lg p-3 flex items-center gap-3"
              >
                <span className="w-10 h-10 rounded-lg bg-accent-s text-accent grid place-items-center">
                  <Icon n={ic} s={20} />
                </span>
                <span className="text-[14px] font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section-wise shelves */}
      <section className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
        <h2 className="font-serif font-bold text-[24px] md:text-[28px]">
          {x("পরিকল্পিত সেকশন", "Planned sections")}
        </h2>
        <p className="text-[15px] text-muted mt-1.5">
          {x(
            "যে সেকশনগুলো নিয়ে আমরা কাজ করছি। আগ্রহ থাকলে বেছে নিয়ে জানান।",
            "The sections we are working on. Select the ones you need.",
          )}
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NEW_BOOK_SECTIONS.map((s) => {
            const on = sections.includes(s.key);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggle(s.key)}
                className={`text-left rounded-lg border p-4 flex items-center gap-3 transition-colors cursor-pointer ${
                  on
                    ? "border-accent bg-accent-s"
                    : "border-line bg-surface hover:bg-surface2"
                }`}
              >
                <span
                  className={`w-11 h-11 rounded-lg grid place-items-center shrink-0 ${
                    on ? "bg-accent text-accent-c" : "bg-accent-s text-accent"
                  }`}
                >
                  <Icon n={s.icon} s={22} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[15px]">
                    {x(s.label[0], s.label[1])}
                  </div>
                  <div className="text-[13px] text-muted">
                    {x("পরিকল্পিত স্টক", "Planned stock")}: {n(stockFor(s.key))}
                  </div>
                </div>
                <Icon
                  n={on ? "CircleCheck" : "Plus"}
                  s={18}
                  c={on ? "text-accent" : "text-muted"}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Preview catalogue */}
      <section className="border-y border-line bg-surface">
        <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-serif font-bold text-[24px] md:text-[28px]">
                {x("প্রস্তাবিত বইয়ের নমুনা", "Sample of planned titles")}
              </h2>
              <p className="text-[15px] text-muted mt-1.5">
                {x(
                  "এন্ট্রি-লেভেল দাম ও স্টক দেখানো হচ্ছে (নমুনা ডেটা)।",
                  "Indicative prices and stock shown (sample data).",
                )}
              </p>
            </div>
            <Badge t="warn" icon="EyeOff">
              {x("এখনো বিক্রি শুরু হয়নি", "Not on sale yet")}
            </Badge>
          </div>

          <div className="mt-6 grid gap-3">
            {NEW_BOOKS.map((b) => {
              const section = NEW_BOOK_SECTIONS.find((s) => s.key === b.section);
              const off = b.mrp > 0 ? Math.round((1 - b.price / b.mrp) * 100) : 0;
              const tone =
                b.status === "out"
                  ? "bad"
                  : b.status === "low"
                    ? "warn"
                    : "ok";
              const statusLabel =
                b.status === "out"
                  ? x("স্টক নেই", "Sold out")
                  : b.status === "low"
                    ? x("স্টক কম", "Low stock")
                    : x("স্টকে আছে", "In stock");
              return (
                <div
                  key={b.id}
                  className="bg-bg border border-line rounded-lg p-4 flex flex-wrap items-center gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[15px] line-clamp-1">
                      {b.t}
                    </div>
                    <div className="text-[13px] text-muted">
                      {b.a} · {b.publisher}
                    </div>
                  </div>
                  <div className="hidden sm:block">
                    <Badge t="acc" icon={section?.icon || "BookMarked"}>
                      {section ? x(section.label[0], section.label[1]) : b.section}
                    </Badge>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-serif font-bold text-[17px]">
                      ৳{n(b.price)}
                    </span>
                    <s className="text-[12px] text-muted">
                      ৳{n(b.mrp)}
                    </s>
                    {off > 0 && <Badge t="ok">{n(off)}%</Badge>}
                  </div>
                  <div className="text-[13px] text-muted w-24">
                    {x("স্টক", "Stock")}: {n(b.stock)}
                  </div>
                  <Badge t={tone as "ok" | "warn" | "bad"}>{statusLabel}</Badge>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Notify */}
      <section id="notify" className="max-w-[1160px] mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="rounded-2xl border border-line bg-surface p-6 md:p-8 grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="grid gap-3">
            <h2 className="font-serif font-bold text-[24px] md:text-[28px]">
              {x("আগ্রহ জানান", "Register your interest")}
            </h2>
            <p className="text-[15px] text-muted">
              {x(
                "ফোন, ইমেইল বা মেসেঞ্জার আইডি দিন। নতুন বই চালু হলে প্রথমে আপনাকে জানাব। এটি কোনো অর্ডার নয় এবং কোনো অগ্রিম টাকা লাগবে না।",
                "Leave a phone, email or messenger ID. We will tell you first when new books go live. This is not an order and requires no advance payment.",
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {NEW_BOOK_SECTIONS.filter((s) => sections.includes(s.key)).map(
                (s) => (
                  <Badge key={s.key} t="acc" icon={s.icon}>
                    {x(s.label[0], s.label[1])}
                  </Badge>
                ),
              )}
              {sections.length === 0 && (
                <span className="text-[13px] text-muted">
                  {x(
                    "উপরে সেকশন বেছে নিলে এখানে দেখা যাবে।",
                    "Pick sections above and they will appear here.",
                  )}
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 mt-1">
              <input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={x(
                  "ফোন / ইমেইল / মেসেঞ্জার",
                  "Phone / Email / Messenger",
                )}
                className="flex-1 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
              <Btn
                icon="BellRing"
                onClick={() =>
                  setToast(
                    x(
                      "ধন্যবাদ! নতুন বই চালু হলে জানানো হবে।",
                      "Thanks! We will notify you when new books launch.",
                    ),
                  )
                }
              >
                {x("জানান", "Notify me")}
              </Btn>
            </div>
          </div>

          <div className="bg-bg border border-line rounded-lg p-5 grid gap-3 content-start">
            <div className="font-semibold flex items-center gap-2">
              <Icon n="ShieldCheck" s={18} c="text-accent" />
              {x("আমাদের প্রতিশ্রুতি", "Our promise")}
            </div>
            {[
              x("অরিজিনাল ও নতুন বই, যাচাই করা সোর্স থেকে।", "Original new books from verified sources."),
              x("অগ্রিম টাকা নেওয়া হবে না।", "No advance payment will be taken."),
              x("চাহিদা ও শ্রেণি অনুযায়ী সেকশন সাজানো।", "Shelves arranged by demand and section."),
              x("দামে ছাড় ও সাশ্রয়ী প্যাকেজ।", "Discounted prices and affordable bundles."),
            ].map((t) => (
              <div key={t} className="flex items-start gap-2 text-[14px]">
                <Icon n="CircleCheck" s={16} c="text-accent shrink-0 mt-0.5" />
                {t}
              </div>
            ))}
            <Link
              href="/listings"
              className="text-[14px] text-accent font-semibold inline-flex items-center gap-1 mt-1"
            >
              {x("এখনই পুরনো বই দেখুন", "Browse used books now")}
              <Icon n="ArrowRight" s={16} />
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
