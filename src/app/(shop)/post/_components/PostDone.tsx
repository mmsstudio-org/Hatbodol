"use client";

import Link from "next/link";
import { useT2 } from "@/lib/i18n";
import { Badge, Icon } from "@/components/ui";

export default function PostDone() {
  const x = useT2();
  return (
    <div className="container py-16 grid place-items-center min-h-[60vh]">
      <div className="w-full md:w-[560px] grid gap-4 justify-items-center text-center">
        <span className="w-16 h-16 rounded-full bg-accent-s text-accent grid place-items-center">
          <Icon n="Hourglass" s={32} />
        </span>
        <h1 className="font-serif font-bold text-[22px] leading-snug">
          {x(
            "পর্যালোচনায় আছে, ২৪ ঘণ্টার মধ্যে সক্রিয় হবে",
            "In review, goes active within 24 hours",
          )}
        </h1>
        <p className="text-[14px] text-muted">
          {x(
            "বিশ্বস্ত হতে ২টি নিশ্চিত লেনদেন লাগবে। তারপর সরাসরি সক্রিয় হবে।",
            "After 2 confirmed deals you become trusted and posts go live instantly.",
          )}
        </p>
        <Badge t="info" icon="Hourglass">
          {x("পর্যালোচনায়", "Under Review")}
        </Badge>
        <div className="flex gap-2 flex-wrap justify-center">
          <Link
            href="/my-listings"
            className="inline-flex items-center h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
          >
            {x("আমার লিস্টিংয়ে যান", "Go to My Listings")}
          </Link>
          <Link
            href="/listings"
            className="inline-flex items-center h-11 px-4 rounded-[6px] border border-line font-semibold"
          >
            {x("বইয়ের তালিকায় ফিরুন", "Back to listings")}
          </Link>
        </div>
      </div>
    </div>
  );
}
