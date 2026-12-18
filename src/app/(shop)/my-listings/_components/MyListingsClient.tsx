// HatBadal — my listings, wired to the real database.
// GET /api/my-listings?tab=&page=, 10 per page, with per-tab counts.

"use client";

import { toast } from "react-toastify";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend, isUnauthorized } from "@/lib/api";
import SignInRequired from "@/components/auth/SignInRequired";
import { useSession } from "next-auth/react";
import { useT2 } from "@/lib/i18n";
import {
  Badge,
  Banner,
  Btn,
  Empty,
  LinkBtn,
  NativeSelect,
  Pagination,
  SkeletonCardGrid,
} from "@/components/ui";
import MyListingCard, { type MyListingItem } from "./MyListingCard";
import DeclineProposalModal from "@/components/proposals/DeclineProposalModal";
import AcceptProposalModal from "@/components/proposals/AcceptProposalModal";
import type { ApiProposalMini } from "@/lib/shop";
import MyListingsTabs from "./MyListingsTabs";
import { trackEvent } from "@/lib/analytics";
import RevertSoldModal from "@/components/listings/RevertSoldModal";
import CloseListingModal from "@/components/listings/CloseListingModal";
import {
  LISTING_SORT_OPTIONS,
  type ListingSort,
} from "@/lib/listing-sort";

type TabKey = "active" | "reserved" | "sold" | "review" | "assumed";
const TABS: TabKey[] = ["active", "reserved", "sold", "review", "assumed"];
const PER_PAGE = 10;

type Action =
  | { kind: "sold"; listingId: string }
  | { kind: "release"; listingId: string }
  | { kind: "reactivate"; listingId: string }
  | { kind: "close"; listingId: string }
  | {
      kind: "accept";
      proposalId: string;
      sellerNote?: string;
      sellerShareContact?: boolean;
    }
  | { kind: "reject"; proposalId: string; reason: string; block: boolean }
  | { kind: "unblock"; listingId: string; buyerId: string }
  | {
      kind: "revert-sold";
      listingId: string;
      reason: string;
      blockBuyer: boolean;
    };

interface MyListingsResponse {
  items: MyListingItem[];
  total: number;
  totalPages: number;
  counts: Record<TabKey, number>;
}

export default function MyListingsClient() {
  const x = useT2();
  const queryClient = useQueryClient();
  const { status: sessionStatus } = useSession();

  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<ListingSort>("newest");
  const [declineTarget, setDeclineTarget] =
    useState<ApiProposalMini | null>(null);
  const [acceptTarget, setAcceptTarget] =
    useState<ApiProposalMini | null>(null);
  const [revertTarget, setRevertTarget] = useState<MyListingItem | null>(
    null,
  );
  const [closeTarget, setCloseTarget] = useState<MyListingItem | null>(null);

  const {
    data,
    isFetching: loading,
    isError: loadError,
    error: loadErr,
    refetch,
  } = useQuery({
    queryKey: ["my-listings", TABS[tab], page, sort],
    queryFn: () =>
      apiGet<MyListingsResponse>(
        `/api/my-listings?tab=${TABS[tab]}&page=${page}&perPage=${PER_PAGE}&sort=${sort}`,
      ),
    enabled: sessionStatus === "authenticated",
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
      if (action.kind === "unblock") {
        return apiSend(`/api/listings/${action.listingId}/unblock`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ buyerId: action.buyerId }),
        });
      }
      const url =
        action.kind === "accept"
          ? `/api/proposals/${action.proposalId}/accept`
          : action.kind === "reject"
            ? `/api/proposals/${action.proposalId}/reject`
            : `/api/listings/${action.listingId}/${action.kind}`;
      return apiSend(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action.kind === "revert-sold"
            ? { reason: action.reason, blockBuyer: action.blockBuyer }
            : action.kind === "reject"
            ? { reason: action.reason, block: action.block }
            : action.kind === "accept"
              ? {
                  sellerNote: action.sellerNote ?? "",
                  sellerShareContact: action.sellerShareContact !== false,
                }
              : {},
        ),
      });
    },
    onSuccess: (_d, action) => {
      const item =
        action.kind === "accept" || action.kind === "reject"
          ? items.find((listing) =>
              listing.proposals.some((p) => p.id === action.proposalId),
            )
          : items.find((listing) => listing.id === action.listingId);
      if (item) {
        const proposal =
          action.kind === "accept" || action.kind === "reject"
            ? item.proposals.find((p) => p.id === action.proposalId)
            : item.reservedProposal;
        const params = {
          item_id: item.id,
          module: item.module?.toLowerCase() ?? "books",
          category: item.categoryKey,
          area_slug: item.areaSlug,
          offer_price: proposal?.offerPrice ?? item.price,
          asking_price: item.price,
          value: proposal?.offerPrice ?? item.price,
          currency: "BDT",
        };
        if (action.kind === "accept") {
          trackEvent("proposal_accepted", params);
          trackEvent("proposal_reserved", params);
        } else if (action.kind === "reject") {
          trackEvent("proposal_declined", {
            ...params,
            blocked_buyer: action.block,
          });
        } else if (action.kind === "sold") {
          trackEvent("sale_completed", { ...params, actor_role: "seller" });
        } else if (action.kind === "release") {
          trackEvent("proposal_released", params);
        }
      }
      toast.success(
        action.kind === "accept"
          ? x("৭২ ঘণ্টার জন্য রিজার্ভ করা হয়েছে", "Reserved for 72 hours")
          : action.kind === "reject"
            ? x("প্রস্তাব প্রত্যাখ্যান করা হয়েছে", "Proposal declined")
            : action.kind === "unblock"
              ? x("ব্লক তুলে নেওয়া হয়েছে", "Buyer unblocked")
            : action.kind === "revert-sold"
              ? x("লিস্টিং আবার Active হয়েছে", "Listing is Active again")
            : action.kind === "close"
              ? x("লিস্টিং সরিয়ে ফেলা হয়েছে", "Listing closed")
            : action.kind === "sold"
              ? x("বিক্রি সম্পন্ন", "Marked as sold")
              : action.kind === "release"
                ? x("আবার সক্রিয়", "Reactivated")
                : x("আবার সক্রিয় করা হয়েছে", "Reactivated"),
      );
      setDeclineTarget(null);
      setAcceptTarget(null);
      setRevertTarget(null);
      setCloseTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
    onError: (e) => {
      toast.error(e.message || x("কাজটি হয়নি", "Action failed"));
    },
  });
  const acting = actionMutation.isPending;

  const onAction = (action: Action) => {
    if (action.kind === "accept" && action.sellerShareContact === undefined) {
      const target = items
        .flatMap((item) => item.proposals)
        .find((p) => p.id === action.proposalId);
      if (target) {
        setAcceptTarget(target);
        return;
      }
    }
    actionMutation.mutate(action);
  };

  const changeTab = (i: number) => {
    setTab(i);
    setPage(1);
  };

  if (sessionStatus === "unauthenticated" || (loadError && isUnauthorized(loadErr))) {
    return (
      <div className="container py-10">
        <SignInRequired
          nextPath="/my-listings"
          icon="BookMarked"
          text={[
            "আমার লিস্টিং দেখতে সাইন ইন করা থাকতে হবে।",
            "You need to be signed in to see your listings.",
          ]}
        />
      </div>
    );
  }

  return (
    <div className="container py-4 md:py-6">
      <div>
        <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-3">
          {x("আমার লিস্টিং", "My Listings")}
        </h1>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <MyListingsTabs
            tab={tab}
            onChange={changeTab}
            counts={TABS.map((t) => counts[t])}
          />
          <NativeSelect
            ariaLabel={x("সাজান", "Sort my listings")}
            value={sort}
            onChange={(v) => {
              setSort(v as ListingSort);
              setPage(1);
            }}
            className="w-48 shrink-0"
            options={LISTING_SORT_OPTIONS.map(([v, bn, en]) => ({
              value: v,
              label: x(bn, en),
            }))}
          />
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {loading ? (
            <SkeletonCardGrid
              cards={4}
              label={x("আমার লিস্টিং লোড হচ্ছে", "Loading my listings")}
              className="grid gap-4 md:col-span-2 md:grid-cols-2"
            />
          ) : loadError && isUnauthorized(loadErr) ? (
            <div className="md:col-span-2">
              <SignInRequired
                nextPath="/my-listings"
                icon="BookMarked"
                text={[
                  "আমার লিস্টিং দেখতে সাইন ইন করা থাকতে হবে।",
                  "You need to be signed in to see your listings.",
                ]}
              />
            </div>
          ) : loadError ? (
            <div className="md:col-span-2">
              <Empty
                icon="TriangleAlert"
                title={x("তালিকা লোড হয়নি", "Listings did not load")}
                text={x("আবার চেষ্টা করুন।", "Please try again.")}
                action={
                  <Btn size="sm" v="secondary" onClick={() => void refetch()}>
                    {x("আবার চেষ্টা", "Retry")}
                  </Btn>
                }
              />
            </div>
          ) : items.length === 0 ? (
            <div className="md:col-span-2">
              <Empty
                icon="BookOpen"
                title={x("কোনো লিস্টিং নেই", "No listings")}
                text={x("এই তালিকায় এখন কিছু নেই।", "There is nothing in this list yet.")}
                action={
                  <LinkBtn href="/post" icon="Plus">
                    {x("নতুন পোস্ট করুন", "Post a book")}
                  </LinkBtn>
                }
              />
            </div>
          ) : (
            items.map((item) => (
              <MyListingCard
                key={item.id}
                item={item}
                onAction={onAction}
                onDecline={setDeclineTarget}
                onUnblock={(listingId, buyerId) =>
                  onAction({ kind: "unblock", listingId, buyerId })
                }
                onRevertSold={setRevertTarget}
                onCloseListing={setCloseTarget}
                acting={acting}
              />
            ))
          )}
        </div>

        {acceptTarget && (
          <AcceptProposalModal
            buyerName={
              acceptTarget.buyerFirstName ??
              acceptTarget.buyerName ??
              x("ক্রেতা", "Buyer")
            }
            buyerImage={acceptTarget.buyerImage}
            acting={acting}
            onClose={() => setAcceptTarget(null)}
            onConfirm={(sellerNote, sellerShareContact) =>
              actionMutation.mutate({
                kind: "accept",
                proposalId: acceptTarget.id,
                sellerNote,
                sellerShareContact,
              })
            }
          />
        )}

        {revertTarget && (
          <RevertSoldModal
            title={revertTarget.title}
            buyerMarkedSold={Boolean(revertTarget.soldMarkedByBuyer)}
            acting={acting}
            onClose={() => setRevertTarget(null)}
            onConfirm={(reason, blockBuyer) =>
              actionMutation.mutate({
                kind: "revert-sold",
                listingId: revertTarget.id,
                reason,
                blockBuyer,
              })
            }
          />
        )}

        {closeTarget && (
          <CloseListingModal
            title={closeTarget.title}
            pendingCount={
              closeTarget.proposals.filter((pr) => pr.status === "PENDING")
                .length
            }
            acting={acting}
            onClose={() => setCloseTarget(null)}
            onConfirm={() =>
              actionMutation.mutate({ kind: "close", listingId: closeTarget.id })
            }
          />
        )}

        {declineTarget && (
          <DeclineProposalModal
            buyerName={
              declineTarget.buyerFirstName ??
              declineTarget.buyerName ??
              x("ক্রেতা", "Buyer")
            }
            acting={acting}
            onClose={() => setDeclineTarget(null)}
            onConfirm={(reason, block) =>
              onAction({
                kind: "reject",
                proposalId: declineTarget.id,
                reason,
                block,
              })
            }
          />
        )}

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

        {counts.assumed > 0 && (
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
        )}

      </div>
    </div>
  );
}
