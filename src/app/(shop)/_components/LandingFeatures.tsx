"use client";

import { useT2 } from "@/lib/i18n";
import { FeatureCard, SectionHead } from "./LandingParts";

export default function LandingFeatures() {
  const x = useT2();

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

  return (
    <section id="features" className="container py-12 md:py-16">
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
  );
}
