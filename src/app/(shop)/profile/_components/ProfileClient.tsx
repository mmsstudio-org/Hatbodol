"use client";

import Link from "next/link";
import { useT2, useLang } from "@/lib/i18n";
import { LISTINGS } from "@/lib/data";
import {
  Avatar,
  Badge,
  Btn,
  Icon,
  ListingCard,
  Verif,
} from "@/components/ui";

export default function ProfileClient() {
  const x = useT2();
  const lang = useLang();

  const verification: { key: string; label: [string, string]; done: boolean; hint: [string, string] }[] = [
    { key: "l0", label: ["স্তর ০ · গুগল", "L0 Google"], done: true, hint: ["সম্পন্ন", "Done"] },
    { key: "l1", label: ["স্তর ১ · ফোন ওটিপি", "L1 Phone OTP"], done: true, hint: ["সম্পন্ন", "Done"] },
    { key: "l2", label: ["স্তর ২ · আইডি", "L2 ID"], done: false, hint: ["এনআইডি / শিক্ষার্থী আইডি দিন", "Add NID / Student ID"] },
  ];

  const stats: [string, number][] = [
    [x("নিশ্চিত লেনদেন", "Confirmed"), 7],
    [x("বিক্রি", "Sold"), 5],
    [x("কেনা", "Bought"), 2],
  ];

  const favorites = LISTINGS.slice(1, 3);

  return (
    <div className="container py-4 md:py-6">
      <div className="max-w-[900px] grid gap-5">
      <div className="bg-surface border border-line rounded-lg p-4 flex items-center gap-4">
        <Avatar n={x("রাফি", "Rafi")} s={64} />
        <div className="flex-1 min-w-0">
          <div className="font-serif font-bold text-[20px]">
            {x("রাফি", "Rafi")}
          </div>
          <div className="text-[13px] text-muted">
            {x("বাউ ক্যাম্পাস, ময়মনসিংহ", "BAU Campus, Mymensingh")}
          </div>
          <div className="flex gap-1 mt-1.5 flex-wrap">
            <Verif lv={1} />
            <Badge t="warn" icon="Heart">
              {x("সহায়ক", "Supporter")}
            </Badge>
          </div>
        </div>
        <div className="hidden sm:flex gap-2">
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] border border-line font-semibold"
          >
            <Icon n="Settings" s={18} />
            {x("সেটিংস", "Settings")}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {stats.map(([l, v]) => (
          <div
            key={l}
            className="bg-surface border border-line rounded-lg p-4 text-center"
          >
            <div className="font-serif font-bold text-[24px]">
              {lang === "bn" ? String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]) : v}
            </div>
            <div className="text-[12px] text-muted">{l}</div>
          </div>
        ))}
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
        <div className="font-semibold">{x("যাচাই", "Verification")}</div>
        {verification.map((v) => (
          <div key={v.key} className="flex items-center gap-2 text-[14px]">
            <Icon
              n={v.done ? "CircleCheck" : "Circle"}
              c={v.done ? "text-accent" : "text-muted"}
            />
            <span className="flex-1">{x(v.label[0], v.label[1])}</span>
            {v.done ? (
              <span className="text-muted">{x(v.hint[0], v.hint[1])}</span>
            ) : (
              <Btn size="sm" v="secondary">
                {x(v.hint[0], v.hint[1])}
              </Btn>
            )}
          </div>
        ))}
        <div className="h-1.5 rounded-full bg-line">
          <div className="h-full w-2/3 bg-accent rounded-full" />
        </div>
      </div>

      <div>
        <h2 className="font-semibold mb-3">{x("প্রিয় তালিকা", "Favorites")}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          {favorites.map((l) => (
            <ListingCard key={l.id} d={l} fav href={`/listing/${l.id}`} />
          ))}
        </div>
      </div>

      <div className="grid gap-2 sm:hidden">
        <Link
          href="/settings"
          className="inline-flex items-center justify-center gap-2 h-11 rounded-[6px] border border-line font-semibold"
        >
          <Icon n="Settings" s={18} />
          {x("সেটিংস", "Settings")}
        </Link>
      </div>

      <Link
        href="/login"
        className="inline-flex items-center justify-center gap-2 h-11 rounded-[6px] border border-line text-bad font-semibold"
      >
        <Icon n="LogIn" s={18} />
        {x("লগআউট", "Log out")}
      </Link>
      </div>
    </div>
  );
}