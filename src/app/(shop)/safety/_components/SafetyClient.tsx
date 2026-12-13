"use client";

import { useEffect, useRef } from "react";
import { useT2 } from "@/lib/i18n";
import { trackEvent } from "@/lib/analytics";
import { Banner, Icon, LinkBtn } from "@/components/ui";

export default function SafetyClient() {
  const x = useT2();
  const safetyViewFired = useRef(false);
  useEffect(() => {
    if (safetyViewFired.current) return;
    safetyViewFired.current = true;
    trackEvent("safety_view", { page_path: "/safety" });
  }, []);

  const sections: {
    icon: string;
    title: [string, string];
    points: [string, string][];
  }[] = [
    {
      icon: "MapPin",
      title: ["দেখা করার নিয়ম", "Meeting rules"],
      points: [
        [
          "জনসমাগমের জায়গায়, দিনের বেলায় দেখা করুন। যেমন: টাউন হল, গাঙ্গিনারপাড়ের ব্যস্ত এলাকা, বা ক্যাম্পাসের ভেতরে খোলা জায়গা।",
          "Meet in a busy public place, during the day, such as Town Hall, a crowded area, or an open spot on campus.",
        ],
        [
          "সম্ভব হলে বন্ধুকে সঙ্গে নিন, অথবা কোথায় যাচ্ছেন, কার সঙ্গে দেখা করছেন, তা কাউকে জানিয়ে যান।",
          "Bring a friend if you can, or tell someone where you are going and who you are meeting.",
        ],
        [
          "কারো বাড়ি বা মেসে প্রথম দেখা করতে যাবেন না। মেস সিট দেখতে গেলে সঙ্গে কাউকে নিন।",
          "Never go to someone's home or mess for a first meeting. Take someone along when visiting a mess seat.",
        ],
      ],
    },
    {
      icon: "HandCoins",
      title: ["টাকা দেওয়ার নিয়ম", "Payment rules"],
      points: [
        [
          "জিনিস হাতে দেখে, যাচাই করে, তারপর সামনাসামনি নগদে টাকা দিন।",
          "Inspect the item in person first, then pay in cash, face to face.",
        ],
        [
          "কোনো অগ্রিম পেমেন্ট নয়। বিকাশ, ব্যাংক বা অন্য কোনো মাধ্যমে আগাম টাকা চাইলে সেটাই প্রতারণার লক্ষণ।",
          "Never pay in advance. Anyone asking for money early by bKash, bank or any other channel is a red flag.",
        ],
        [
          "বইয়ের পাতা, সংস্করণ ও অবস্থা দেখে নিন। দাম নিয়ে সন্দেহ হলে অন্য বিজ্ঞাপনের সঙ্গে তুলনা করুন।",
          "Check the book's pages, edition and condition. If the price looks odd, compare it with other listings.",
        ],
      ],
    },
    {
      icon: "EyeOff",
      title: ["যা শেয়ার করবেন না", "What not to share"],
      points: [
        [
          "বিজ্ঞাপনের বিবরণে ফোন নম্বর, ঠিকানা বা সামাজিক যোগাযোগের আইডি দেবেন না। যোগাযোগ হয় শুধু সাইটের প্রস্তাবের মাধ্যমে।",
          "Do not put phone numbers, addresses or social media IDs in a listing description. Contact happens only through proposals on the site.",
        ],
        [
          "কাউকে ওটিপি, পাসওয়ার্ড বা বিকাশের পিন কখনো দেবেন না। হাতবদলের প্রশাসক কখনো এসব চান না।",
          "Never share OTPs, passwords or bKash PINs with anyone. A HatBodol admin never asks for these.",
        ],
        [
          "মেস সিটের ক্ষেত্রে সঠিক ঠিকানা তখনই জানাবেন, যখন মালিক প্রস্তাব গ্রহণ করবেন।",
          "For mess seats, share the exact address only after the owner accepts your proposal.",
        ],
      ],
    },
    {
      icon: "TriangleAlert",
      title: ["সন্দেহজনক লক্ষণ", "Warning signs"],
      points: [
        [
          "দাম অস্বাভাবিক কম, তাড়াহুড়ো করে টাকা চাওয়া, জনসমাগমের জায়গায় দেখা করতে না চাওয়া, বা বারবার অগ্রিম পেমেন্টের চাপ দেওয়া।",
          "A price that looks too low, rushing you to pay, refusing to meet in public, or repeated pressure to pay in advance.",
        ],
        [
          "এমন কিছু দেখলে লেনদেন বাতিল করুন এবং বিজ্ঞাপনটি রিপোর্ট করুন।",
          "If you see any of these, cancel the deal and report the listing.",
        ],
      ],
    },
    {
      icon: "Siren",
      title: ["জরুরি অবস্থায় কী করবেন", "In an emergency"],
      points: [
        [
          "বিপদে পড়লে বা হুমকি পেলে সঙ্গে সঙ্গে ৯৯৯ নম্বরে কল করুন।",
          "If you are in danger or threatened, call 999 immediately.",
        ],
        [
          "প্রমাণ রাখুন: কথোপকথন ও লেনদেনের স্ক্রিনশট সংরক্ষণ করুন, রিপোর্ট করার সময় তা কাজে লাগবে।",
          "Keep evidence: save screenshots of the conversation and the deal; they help when you report.",
        ],
      ],
    },
    {
      icon: "Flag",
      title: ["রিপোর্ট কীভাবে করবেন", "How to report"],
      points: [
        [
          "সংশ্লিষ্ট বিজ্ঞাপনটি খুলে রিপোর্ট বোতামে ক্লিক করুন, কারণ লিখুন, আর বিস্তারিত জানান। রিপোর্ট শুধু প্রশাসক দেখেন।",
          "Open the listing, tap the Report button, choose a reason and add details. Only an admin sees your report.",
        ],
        [
          "কেউ আপনার ফোন নম্বর অপব্যবহার করলে রিপোর্টের কারণে 'ফোন নম্বরের অপব্যবহার' বেছে নিন; প্রশাসক নম্বরটি খুলে দিতে পারেন।",
          "If someone misuses your phone number, choose the phone misuse reason; an admin can unbind the number.",
        ],
        [
          "প্রতিটি রিপোর্ট যাচাই করা হয়। নিয়ম ভঙ্গ প্রমাণিত হলে বিজ্ঞাপন লুকানো, অ্যাকাউন্ট বন্ধ বা অন্য ব্যবস্থা নেওয়া হয়।",
          "Every report is checked. If a rule was broken, the listing may be hidden or the account suspended.",
        ],
      ],
    },
  ];

  return (
    <div className="container py-6 md:py-10">
      <div className="grid gap-5">
        <div>
          <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
            {x("নিরাপত্তা নির্দেশিকা", "Safety Guide")}
          </h1>
          <p className="text-[14px] text-muted mt-1">
            {x(
              "হাতবদলে লেনদেন হয় সামনাসামনি। নিচের নিয়মগুলো মানলে আপনার লেনদেন নিরাপদ থাকবে।",
              "Deals on HatBodol happen face to face. Following these rules keeps your deal safe.",
            )}
          </p>
        </div>

        <Banner t="ok" title={x("নিরাপদ লেনদেন", "Safe dealing")}>
          {x(
            "হাতবদল শুধু যোগাযোগ করিয়ে দেয়; লেনদেনের দায় আপনার। কোনো অগ্রিম পেমেন্ট নয়, জিনিস দেখে নগদে দিন।",
            "HatBodol only connects people; the deal is your responsibility. No advance payment: inspect the item and pay in cash.",
          )}
        </Banner>

        {/* Masonry columns: each card keeps its natural height
            and the next card packs under it, so a short card
            never leaves a void beside a long one. */}
        <div className="columns-1 md:columns-2 gap-5">
        {sections.map((s) => (
          <section
            key={s.title[1]}
            className="bg-surface border border-line rounded-lg p-5 grid gap-2.5 mb-5 break-inside-avoid"
          >
            <div className="flex items-center gap-2 font-semibold">
              <Icon n={s.icon} s={18} c="text-accent" />
              {x(s.title[0], s.title[1])}
            </div>
            <ul className="list-none text-[14px] leading-relaxed grid gap-1.5 text-muted">
              {s.points.map((p) => (
                <li key={p[1]} className="flex gap-2.5">
                  <span
                    aria-hidden
                    className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                  />
                  <span>{x(p[0], p[1])}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        </div>

        <div className="bg-surface border border-line rounded-lg p-5 flex flex-wrap items-center gap-4">
          <span className="w-12 h-12 rounded-full bg-accent-s text-accent grid place-items-center shrink-0">
            <Icon n="ShieldCheck" s={24} />
          </span>
          <div className="flex-1 min-w-52 grid gap-1">
            <b>{x("সন্দেহজনক বিজ্ঞাপন দেখেছেন?", "Spotted a suspicious listing?")}</b>
            <p className="text-[14px] text-muted">
              {x(
                "বিজ্ঞাপনটি খুলে রিপোর্ট বোতাম ব্যবহার করুন। রিপোর্ট করতে লগইন লাগে।",
                "Open the listing and use the Report button. You need to be signed in to report.",
              )}
            </p>
          </div>
          <LinkBtn href="/listings" v="secondary" icon="Flag">
            {x("বিজ্ঞাপন দেখুন", "Browse listings")}
          </LinkBtn>
        </div>
      </div>
    </div>
  );
}
