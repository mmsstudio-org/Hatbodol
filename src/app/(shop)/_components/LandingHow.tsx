"use client";

import { useLang, useT2, num } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import { SectionHead } from "./LandingParts";

export default function LandingHow() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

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

  return (
    <section id="how" className="border-y border-line bg-surface">
      <div className="container py-12 md:py-16">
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
  );
}
