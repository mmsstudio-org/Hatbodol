"use client";

import Link from "next/link";
import { useLang, useT2, num } from "@/lib/i18n";
import { LISTINGS } from "@/lib/data";
import {
  Avatar,
  Banner,
  Book,
  Btn,
  Countdown,
  Status,
} from "@/components/ui";

export type TabKey = "active" | "reserved" | "sold" | "expired";

export interface MyListing {
  id: string;
  listingId: string;
  tab: TabKey;
  buyer?: string;
  reservedFor?: string;
}

export default function MyListingCard({
  item,
  onMove,
}: {
  item: MyListing;
  onMove: (id: string, next: TabKey, msg: string) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const l = LISTINGS.find((x2) => x2.id === item.listingId)!;

  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
      <div className="flex gap-3">
        <div className="w-20 h-16 rounded overflow-hidden shrink-0">
          <Book title="" i={l.i} small />
        </div>
        <div className="flex-1 min-w-0">
          <Link
            href={`/listing/${l.id}`}
            className="font-semibold text-[15px] hover:text-accent line-clamp-1"
          >
            {l.t}
          </Link>
          <div className="text-[13px] text-muted">
            ৳{lang === "bn" ? num(l.p, "bn") : l.p} ·{" "}
            {x(l.area[0], l.area[1])}
          </div>
        </div>
        <Status k={item.tab} />
      </div>

      {item.tab === "active" && (
        <>
          <div className="text-[13px] text-muted">
            {x("৩টি প্রস্তাব", "3 proposals")}
          </div>
          {[
            [x("রাফি", "Rafi"), 300, true],
            [x("সাকিব", "Sakib"), 350, false],
            [x("মিম", "Mim"), 280, false],
          ].map(([n, p, on]) => (
            <div
              key={n as string}
              className={`flex items-center gap-2 p-2 rounded-lg border border-line ${
                on ? "" : "opacity-55"
              }`}
            >
              <Avatar n={n as string} s={30} />
              <div className="flex-1 text-[14px]">
                <b>{n}</b> · ৳
                {lang === "bn" ? num(p as number, "bn") : (p as number)}
              </div>
              <Btn
                size="sm"
                st={on ? "default" : "disabled"}
                onClick={() =>
                  onMove(
                    item.id,
                    "reserved",
                    x("রিজার্ভ করা হয়েছে", "Reserved"),
                  )
                }
              >
                {x("রিজার্ভ", "Reserve")}
              </Btn>
            </div>
          ))}
          <div className="text-[12px] text-muted">
            {x(
              "একটি পণ্যে শুধু একজনকে রিজার্ভ করা যায়।",
              "Only one buyer can be reserved per product.",
            )}
          </div>
        </>
      )}

      {item.tab === "reserved" && (
        <>
          <div className="text-[13px] text-muted">
            {x("রিজার্ভড: মিম", "Reserved for: Mim")}
          </div>
          <Countdown h={18} m={40} warn />
          <div className="flex gap-2">
            <Btn
              size="sm"
              icon="BadgeCheck"
              onClick={() =>
                onMove(
                  item.id,
                  "sold",
                  x("বিক্রি সম্পন্ন", "Marked as sold"),
                )
              }
            >
              {x("বিক্রি সম্পন্ন", "Mark as sold")}
            </Btn>
            <Btn
              size="sm"
              v="secondary"
              onClick={() =>
                onMove(
                  item.id,
                  "active",
                  x("আবার সক্রিয়", "Reactivated"),
                )
              }
            >
              {x("রিলিজ", "Release")}
            </Btn>
          </div>
        </>
      )}

      {item.tab === "sold" && (
        <Banner t="ok" icon="BadgeCheck">
          {x("বিক্রি সম্পন্ন হয়েছে।", "This listing has been sold.")}
        </Banner>
      )}

      {item.tab === "expired" && (
        <div className="grid gap-2">
          <Banner t="warn" icon="CalendarX">
            {x(
              "৩০ দিনে নবায়ন করা হয়নি। আবার সক্রিয় করতে পারেন।",
              "Not renewed in 30 days. You can reactivate it.",
            )}
          </Banner>
          <Btn
            size="sm"
            icon="RotateCcw"
            onClick={() =>
              onMove(item.id, "active", x("আবার সক্রিয়", "Reactivated"))
            }
          >
            {x("আবার সক্রিয় করুন", "Reactivate")}
          </Btn>
        </div>
      )}
    </div>
  );
}
