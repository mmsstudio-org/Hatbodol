"use client";

import Link from "next/link";
import { useT2 } from "@/lib/i18n";
import { Badge, Icon } from "@/components/ui";

type Kind = "privacy" | "terms";

const CONTENT: Record<
  Kind,
  { title: [string, string]; intro: [string, string]; sections: [string, string][][] }
> = {
  privacy: {
    title: ["গোপনীয়তা নীতি", "Privacy Policy"],
    intro: [
      "হাতবদল আপনার গোপনীয়তাকে গুরুত্ব দেয়। এই নীতিতে আমরা কী তথ্য সংগ্রহ করি এবং কীভাবে ব্যবহার করি তা ব্যাখ্যা করা হয়েছে।",
      "HatBodol respects your privacy. This policy explains what information we collect and how we use it.",
    ],
    sections: [
      [
        ["আমরা যা সংগ্রহ করি", "What we collect"],
        [
          "গুগল লগইনে আপনার নাম, প্রোফাইল ছবি ও ইমেইল; এবং আপনি দেওয়া এলাকা, বিজ্ঞাপন ও প্রস্তাবের তথ্য।",
          "With Google login: your name, profile photo and email; plus the area, listings and proposals you provide.",
        ],
      ],
      [
        ["কীভাবে ব্যবহার করি", "How we use it"],
        [
          "বই কেনাবেচা সহজ করতে, নিরাপত্তা বজায় রাখতে এবং আপনার যোগাযোগ সহজ করতে।",
          "To make book trading easy, keep the community safe, and enable contact between users.",
        ],
      ],
      [
        ["শেয়ারিং", "Sharing"],
        [
          "আমরা আপনার তথ্য বিক্রি করি না। শুধু আইনগত প্রয়োজন বা নিরাপত্তার স্বার্থে সীমিত শেয়ার হতে পারে।",
          "We do not sell your information. We may share limited data only for legal or safety reasons.",
        ],
      ],
      [
        ["নিরাপত্তা", "Security"],
        [
          "যাচাই, রিপোর্ট ও মডারেশন ব্যবস্থার মাধ্যমে নিরাপদ পরিবেশ রাখার চেষ্টা করি।",
          "We use verification, reporting and moderation to keep the environment safe.",
        ],
      ],
      [
        ["যোগাযোগ", "Contact"],
        [
          "প্রশ্ন থাকলে support@hatbodol.app এ ইমেইল করুন।",
          "For questions, email support@hatbodol.app.",
        ],
      ],
    ],
  },
  terms: {
    title: ["শর্তাবলি", "Terms & Conditions"],
    intro: [
      "লগইন বা সাইন আপ করলে আপনি নিচের শর্তাবলি মেনে নিচ্ছেন। অনুগ্রহ করে মনোযোগ দিয়ে পড়ুন।",
      "By logging in or signing up you accept the terms below. Please read them carefully.",
    ],
    sections: [
      [
        ["গ্রহণযোগ্যতা", "Acceptance"],
        [
          "সাইন আপ করার মাধ্যমে আপনি এই শর্তাবলি ও গোপনীয়তা নীতি অনুমোদন করছেন।",
          "By signing up you approve these terms and the Privacy Policy.",
        ],
      ],
      [
        ["ব্যবহারের নিয়ম", "Rules of use"],
        [
          "শুধু নিজের বই বিক্রি করুন। ভুয়া বা নকল বই সম্পূর্ণ নিষিদ্ধ।",
          "Sell only your own books. Fake or pirated books are strictly prohibited.",
        ],
      ],
      [
        ["লেনদেন", "Deals"],
        [
          "হাতবদল শুধু যোগাযোগ করিয়ে দেয়; লেনদেনের দায় ব্যবহারকারীর। কোনো অগ্রিম পেমেন্ট নয়।",
          "HatBodol only connects people; the deal is your responsibility. No advance payment.",
        ],
      ],
      [
        ["নিষিদ্ধ কাজ", "Prohibited"],
        [
          "প্রতারণা, হয়রানি, বা বর্ণনায় ফোন নম্বর/ঠিকানা দেওয়া নিষিদ্ধ।",
          "Fraud, harassment, or putting phone numbers/addresses in descriptions is prohibited.",
        ],
      ],
      [
        ["অ্যাকাউন্ট", "Account"],
        [
          "নিয়ম ভঙ্গ করলে অ্যাকাউন্ট বন্ধ বা সীমাবদ্ধ করা হতে পারে।",
          "Accounts may be suspended or limited for violating the rules.",
        ],
      ],
      [
        ["পরিবর্তন", "Changes"],
        [
          "শর্তাবলি সময় সময় পরিবর্তন হতে পারে; গুরুত্বপূর্ণ পরিবর্তন জানানো হবে।",
          "These terms may change over time; significant changes will be communicated.",
        ],
      ],
    ],
  },
};

export default function LegalArticle({ kind }: { kind: Kind }) {
  const x = useT2();
  const c = CONTENT[kind];

  return (
    <div className="container pt-8 pb-6 md:pt-12 md:pb-10">
      <div className="max-w-[760px]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-accent"
        >
          <Icon n="ArrowLeft" s={16} />
          {x("হোমে ফিরুন", "Back to home")}
        </Link>

        <div className="mt-4 flex items-center gap-3 flex-wrap">
          <h1 className="font-serif font-bold text-[26px] md:text-[32px]">
            {x(c.title[0], c.title[1])}
          </h1>
          <Badge t="mute" icon="FileText">
            {x("হালনাগাদ: ডিসেম্বর ২০২৬", "Updated: December 2026")}
          </Badge>
        </div>

        <p className="text-[15px] text-muted mt-3 leading-relaxed">
          {x(c.intro[0], c.intro[1])}
        </p>

        <div className="mt-6 grid gap-3">
          {c.sections.map(([heading, body], i) => (
            <section
              key={heading[1]}
              className="bg-surface border border-line rounded-lg p-5"
            >
              <div className="flex items-center gap-2 font-semibold">
                <span className="w-6 h-6 rounded-full bg-accent-s text-accent grid place-items-center text-[12px] font-bold shrink-0">
                  {i + 1}
                </span>
                {x(heading[0], heading[1])}
              </div>
              <p className="text-[14px] text-muted mt-2 leading-relaxed">
                {x(body[0], body[1])}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href={kind === "privacy" ? "/terms" : "/privacy"}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
          >
            <Icon n="FileText" s={16} />
            {kind === "privacy"
              ? x("শর্তাবলি দেখুন", "View Terms & Conditions")
              : x("গোপনীয়তা নীতি দেখুন", "View Privacy Policy")}
          </Link>
          <Link
            href="/support"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
          >
            <Icon n="CircleHelp" s={16} />
            {x("সহায়তা", "Support")}
          </Link>
        </div>
      </div>
    </div>
  );
}
