"use client";

import { useT2 } from "@/lib/i18n";
import { FeatureCard, SectionHead } from "./LandingParts";

export default function LandingSafety() {
  const x = useT2();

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
    <section id="safety" className="border-t border-line bg-surface">
      <div className="container py-12 md:py-16">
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
  );
}
