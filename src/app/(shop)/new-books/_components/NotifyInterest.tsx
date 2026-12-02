"use client";

import Link from "next/link";
import { useT2 } from "@/lib/i18n";
import { NEW_BOOK_SECTIONS } from "@/lib/data";
import { Badge, Btn, Icon } from "@/components/ui";

export default function NotifyInterest({
  sections,
  contact,
  onContactChange,
  onNotify,
}: {
  sections: string[];
  contact: string;
  onContactChange: (value: string) => void;
  onNotify: (message: string) => void;
}) {
  const x = useT2();

  return (
    <section id="notify" className="container py-12 md:py-16">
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
              onChange={(e) => onContactChange(e.target.value)}
              placeholder={x(
                "ফোন / ইমেইল / মেসেঞ্জার",
                "Phone / Email / Messenger",
              )}
              className="flex-1 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
            <Btn
              icon="BellRing"
              onClick={() =>
                onNotify(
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
  );
}
