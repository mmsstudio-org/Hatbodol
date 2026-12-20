"use client";

import { useT2 } from "@/lib/i18n";
import { Badge, Icon, LinkBtn } from "@/components/ui";
import { isModuleOn, useModules } from "@/lib/modules-client";
import { anchorScrollHandler } from "@/lib/scroll";

export default function NewBooksHero() {
  const x = useT2();
  const modules = useModules();
  const live = isModuleOn(modules, "new_books");

  return (
    <section className="relative overflow-hidden border-b border-line bg-surface">
      <div className="relative container py-8 md:py-12 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div className="grid gap-4 content-start">
          {modules !== null && (
            <Badge t="acc" icon="Sparkles">
              {live
                ? x("এখন চালু আছে", "Now live")
                : x("শীঘ্রই আসছে", "Coming soon")}
            </Badge>
          )}
          <h1 className="font-serif font-bold text-[30px] md:text-[40px] leading-tight">
            {x("নতুন ও অরিজিনাল বই", "Brand-new, original books")}
          </h1>
          <p className="text-[16px] text-muted max-w-xl">
            {x(
              live
                ? "নতুন বইয়ের সেকশন এখন চালু আছে, শ্রেণি ও পরীক্ষা অনুযায়ী সাজানো। নিচের সেকশন থেকে বই দেখুন।"
                : "ভবিষ্যতে আমরা সরাসরি নতুন বই সরবরাহ করব, শ্রেণি ও পরীক্ষা অনুযায়ী সাজানো। নিচে থাকা সেকশন থেকে আপনি কোন ধরনের বই চান জানান, দাম ও চাহিদা অনুযায়ী আমরা সাজাব।",
              live
                ? "The new books section is now live, organised by class and exam. Browse the sections below."
                : "In the future we will supply brand-new books directly, organised by class and exam. Tell us which sections you need and we will stock them based on demand.",
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <LinkBtn href="#notify" icon="BellRing" size="lg" onClick={anchorScrollHandler("notify")}>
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
  );
}
