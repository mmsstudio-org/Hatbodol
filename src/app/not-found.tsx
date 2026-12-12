// HatBodol — 404 page. Professional Bangla, links home and to the
// listings feed. No lorem ipsum, no invented contact details.

import Link from "next/link";
import BrandLogo from "@/components/site/BrandLogo";

export default function NotFound() {
  return (
    <div className="container mx-auto p-6 text-center grid gap-3 justify-items-center py-24">
      <BrandLogo size={56} />
      <div className="font-serif font-bold text-[56px] text-accent leading-none">
        ৪০৪
      </div>
      <div className="font-serif font-bold text-[22px]">
        এই পাতাটি পাওয়া যায়নি
      </div>
      <p className="text-muted text-[15px] max-w-md">
        লিংকটি ভুল হতে পারে, অথবা পাতাটি সরিয়ে নেওয়া হয়েছে। হোমে ফিরে
        আবার খুঁজে দেখুন।
      </p>
      <div className="flex gap-2 flex-wrap justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
        >
          হোমে ফিরুন
        </Link>
        <Link
          href="/listings"
          className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-surface text-ink border border-line font-semibold"
        >
          সব বিজ্ঞাপন দেখুন
        </Link>
      </div>
    </div>
  );
}
