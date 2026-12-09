// HatBodol — my listings, wired to the real database.
// GET /api/my-listings?tab=&page=, 10 per page, with per-tab counts.

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Badge, Banner, Icon, Pagination } from "@/components/ui";
import MyListingCard, { type MyListingItem } from "./MyListingCard";
import MyListingsTabs from "./MyListingsTabs";

type TabKey = "active" | "reserved" | "sold" | "review" | "assumed";
const TABS: TabKey[] = ["active", "reserved", "sold", "review", "assumed"];
const PER_PAGE = 10;

type Action =
  | { kind: "sold"; listingId: string }
  | { kind: "release"; listingId: string }
  | { kind: "reactivate"; listingId: string }
  | { kind: "accept"; proposalId: string }
  | { kind: "reject"; proposalId: string };

interface MyListingsResponse {
  items: MyListingItem[];
  total: number;
  totalPages: number;
  counts: Record<TabKey, number>;
}

export default function MyListingsClient() {
  const x = useT2();
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [items, setItems] = useState<MyListingItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState<Record<TabKey, number>>({
    active: 0,
    reserved: 0,
    sold: 0,
    review: 0,
    assumed: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [acting, setActing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // setState only inside the fetch callbacks, guarded by `cancelled`.
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/my-listings?tab=${TABS[tab]}&page=${page}&perPage=${PER_PAGE}`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as MyListingsResponse;
        setItems(data.items);
        setTotal(data.total);
        setTotalPages(Math.max(1, data.totalPages));
        setCounts(data.counts);
        setLoading(false);
        setLoadError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
        setTotal(0);
        setTotalPages(1);
        setLoading(false);
        setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, page, refreshKey]);

  const onAction = (action: Action) => {
    setActing(true);
    const url =
      action.kind === "accept"
        ? `/api/proposals/${action.proposalId}/accept`
        : action.kind === "reject"
          ? `/api/proposals/${action.proposalId}/reject`
          : `/api/listings/${action.listingId}/${action.kind}`;
    fetch(url, { method: "POST" })
      .then((res) => res.json().then((d) => ({ ok: res.ok, data: d as { error?: string } })))
      .then(({ ok, data }) => {
        setActing(false);
        if (!ok) {
          setToast(data.error ?? x("কাজটি হয়নি", "Action failed"));
          return;
        }
        setToast(
          action.kind === "accept"
            ? x("৭২ ঘণ্টার জন্য রিজার্ভ করা হয়েছে", "Reserved for 72 hours")
            : action.kind === "reject"
              ? x("প্রস্তাব প্রত্যাখ্যান করা হয়েছে", "Proposal declined")
              : action.kind === "sold"
                ? x("বিক্রি সম্পন্ন", "Marked as sold")
                : action.kind === "release"
                  ? x("আবার সক্রিয়", "Reactivated")
                  : x("আবার সক্রিয় করা হয়েছে", "Reactivated"),
        );
        setRefreshKey((k) => k + 1);
      })
      .catch(() => {
        setActing(false);
        setToast(x("কাজটি হয়নি", "Action failed"));
      });
  };

  const changeTab = (i: number) => {
    setLoading(true);
    setTab(i);
    setPage(1);
  };

  return (
    <div className="container py-4 md:py-6">
      <div>
        <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-3">
          {x("আমার বিজ্ঞাপন", "My Listings")}
        </h1>
        <MyListingsTabs
          tab={tab}
          onChange={changeTab}
          counts={TABS.map((t) => counts[t])}
        />

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {loading ? (
            <div className="md:col-span-2 text-[14px] text-muted py-10 text-center">
              {x("লোড হচ্ছে", "Loading")}
            </div>
          ) : loadError ? (
            <div className="md:col-span-2 border border-dashed border-line rounded-lg p-10 text-center bg-surface">
              <div className="font-serif font-bold text-[17px]">
                {x("তালিকা লোড হয়নি", "Listings did not load")}
              </div>
              <p className="text-[14px] text-muted">
                {x("আবার চেষ্টা করুন।", "Please try again.")}
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="md:col-span-2 border border-dashed border-line rounded-lg p-10 text-center grid gap-2 justify-items-center bg-surface">
              <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
                <Icon n="BookOpen" s={24} />
              </span>
              <div className="font-serif font-bold text-[17px]">
                {x("কোনো বিজ্ঞাপন নেই", "No listings")}
              </div>
              <p className="text-[14px] text-muted">
                {x("এই তালিকায় এখন কিছু নেই।", "There is nothing in this list yet.")}
              </p>
              <Link
                href="/post"
                className="inline-flex items-center h-9 px-3 rounded-[6px] bg-accent text-accent-c text-[13px] font-semibold"
              >
                {x("নতুন পোস্ট", "New post")}
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <MyListingCard
                key={item.id}
                item={item}
                onAction={onAction}
                acting={acting}
              />
            ))
          )}
        </div>

        <div className="mt-4">
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            perPage={PER_PAGE}
            onChange={(p) => {
              setLoading(true);
              setPage(p);
            }}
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
