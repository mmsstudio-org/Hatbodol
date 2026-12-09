// HatBodol — my listings, wired to the real database.
// GET /api/my-listings?tab=&page=, 10 per page, with per-tab counts.

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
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
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const {
    data,
    isFetching: loading,
    isError: loadError,
  } = useQuery({
    queryKey: ["my-listings", TABS[tab], page],
    queryFn: () =>
      apiGet<MyListingsResponse>(
        `/api/my-listings?tab=${TABS[tab]}&page=${page}&perPage=${PER_PAGE}`,
      ),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const counts = data?.counts ?? {
    active: 0,
    reserved: 0,
    sold: 0,
    review: 0,
    assumed: 0,
  };

  const actionMutation = useMutation({
    mutationFn: (action: Action) => {
      const url =
        action.kind === "accept"
          ? `/api/proposals/${action.proposalId}/accept`
          : action.kind === "reject"
            ? `/api/proposals/${action.proposalId}/reject`
            : `/api/listings/${action.listingId}/${action.kind}`;
      return apiSend(url, { method: "POST" });
    },
    onSuccess: (_d, action) => {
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
      void queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
    onError: (e) => {
      setToast(e.message || x("কাজটি হয়নি", "Action failed"));
    },
  });
  const acting = actionMutation.isPending;

  const onAction = (action: Action) => {
    actionMutation.mutate(action);
  };

  const changeTab = (i: number) => {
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
