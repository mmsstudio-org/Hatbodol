"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Badge, Banner, Icon, Pagination } from "@/components/ui";
import MyListingCard, { type MyListing, type TabKey } from "./MyListingCard";
import MyListingsTabs from "./MyListingsTabs";

export default function MyListingsClient() {
  const x = useT2();
  const [tab, setTab] = useState(0);
  const tabs: TabKey[] = ["active", "reserved", "sold", "expired"];
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const PER_PAGE = 10;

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
  const totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const pageItems = visible.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const count = (s: TabKey) => items.filter((i) => i.tab === s).length;

  const move = (id: string, next: TabKey, msg: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, tab: next } : i)),
    );
    setToast(msg);
  };

  return (
    <div className="container py-4 md:py-6">
      <div>
        <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-3">
          {x("আমার বিজ্ঞাপন", "My Listings")}
        </h1>
        <MyListingsTabs
          tab={tab}
          onChange={(i) => { setTab(i); setPage(1); }}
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
            pageItems.map((item) => (
              <MyListingCard key={item.id} item={item} onMove={move} />
            ))
          )}
        </div>

        <div className="mt-4">
          <Pagination
            page={current}
            totalPages={totalPages}
            total={visible.length}
            perPage={PER_PAGE}
            onChange={setPage}
          />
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
