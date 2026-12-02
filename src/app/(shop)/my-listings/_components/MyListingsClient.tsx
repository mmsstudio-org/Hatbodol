"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT2, useLang, num } from "@/lib/i18n";
import { LISTINGS } from "@/lib/data";
import {
  Avatar,
  Badge,
  Banner,
  Book,
  Btn,
  Countdown,
  Icon,
  Status,
  Tabs,
} from "@/components/ui";

type TabKey = "active" | "reserved" | "sold" | "expired";

interface MyListing {
  id: string;
  listingId: string;
  tab: TabKey;
  buyer?: string;
  reservedFor?: string;
}

export default function MyListingsClient() {
  const x = useT2();
  const lang = useLang();
  const [tab, setTab] = useState(0);
  const tabs: TabKey[] = ["active", "reserved", "sold", "expired"];
  const [toast, setToast] = useState<string | null>(null);

  const [items, setItems] = useState<MyListing[]>([
    { id: "m1", listingId: "hsc-physics-1", tab: "active" },
    { id: "m2", listingId: "hsc-chemistry-2", tab: "active" },
    { id: "m3", listingId: "bcs-preli", tab: "reserved", reservedFor: "মিম", buyer: "Mim" },
    { id: "m4", listingId: "misir-ali", tab: "sold" },
    { id: "m5", listingId: "english-grammar", tab: "expired" },
  ]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const status = tabs[tab];
  const visible = items.filter((i) => i.tab === status);
  const count = (s: TabKey) => items.filter((i) => i.tab === s).length;

  const move = (id: string, next: TabKey, msg: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, tab: next } : i)),
    );
    setToast(msg);
  };

  return (
    <div className="container py-4 md:py-6">
      <div className="max-w-[1000px]">
      <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-3">
        {x("আমার বিজ্ঞাপন", "My Listings")}
      </h1>
      <Tabs
        items={[
          x("সক্রিয়", "Active"),
          x("রিজার্ভড", "Reserved"),
          x("বিক্রি হয়েছে", "Sold"),
          x("মেয়াদ শেষ", "Expired"),
        ]}
        active={tab}
        onChange={setTab}
        counts={[
          count("active"),
          count("reserved"),
          count("sold"),
          count("expired"),
        ]}
      />

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {visible.length === 0 ? (
          <div className="md:col-span-2 border border-dashed border-line rounded-lg p-10 text-center grid gap-2 justify-items-center bg-surface">
            <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
              <Icon n="BookOpen" s={24} />
            </span>
            <div className="font-serif font-bold text-[17px]">
              {x("কোনো বিজ্ঞাপন নেই", "No listings")}
            </div>
            <p className="text-[14px] text-muted">
              {x(
                "এই তালিকায় এখন কিছু নেই।",
                "There is nothing in this list yet.",
              )}
            </p>
            <Link
              href="/post"
              className="inline-flex items-center h-9 px-3 rounded-[6px] bg-accent text-accent-c text-[13px] font-semibold"
            >
              {x("নতুন পোস্ট", "New post")}
            </Link>
          </div>
        ) : (
          visible.map((item) => {
            const l = LISTINGS.find((x2) => x2.id === item.listingId)!;
            return (
              <div
                key={item.id}
                className="bg-surface border border-line rounded-lg p-4 grid gap-3"
              >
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
                            move(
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
                          move(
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
                          move(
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
                        move(item.id, "active", x("আবার সক্রিয়", "Reactivated"))
                      }
                    >
                      {x("আবার সক্রিয় করুন", "Reactivate")}
                    </Btn>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="mt-6">
        <Banner t="warn" icon="Clock" title={x("বিক্রি ধরা হয়েছে", "Assumed Sold")}>
          {x(
            "৭২ ঘণ্টায় কোনো পদক্ষেপ না নিলে ৭ দিনের মধ্যে আবার সক্রিয় করা যায়।",
            "If there is no action in 72 hours, you can reactivate within 7 days.",
          )}
          <div className="mt-2">
            <Badge t="warn" icon="Info">
              {x("স্বয়ংক্রিয় নিয়ম", "Automatic rule")}
            </Badge>
          </div>
        </Banner>
      </div>

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}