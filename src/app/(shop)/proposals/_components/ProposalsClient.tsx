// HatBodol — proposals, wired to the real database.
// Two boxes (sent / received) and four status tabs. Accepting a
// proposal reserves exactly that buyer for 72 hours.

"use client";

import { toast } from "react-toastify";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { apiGet, apiSend, isUnauthorized } from "@/lib/api";
import SignInRequired from "@/components/auth/SignInRequired";
import { useT2 } from "@/lib/i18n";
import {
  Btn,
  Empty,
  LinkBtn,
  Pagination,
  Segmented,
  SkeletonList,
} from "@/components/ui";
import type { ApiProposal } from "@/lib/shop";
import ProposalRow from "./ProposalRow";
import DeclineProposalModal from "@/components/proposals/DeclineProposalModal";
import AcceptProposalModal from "@/components/proposals/AcceptProposalModal";
import { trackEvent } from "@/lib/analytics";

const TAB_STATUS = ["PENDING", "ACCEPTED", "RESERVED", "past"];
const PER_PAGE = 10;

type Action =
  | {
      kind: "accept";
      proposalId: string;
      sellerNote?: string;
      sellerShareContact?: boolean;
    }
  | { kind: "reject"; proposalId: string; reason: string; block: boolean }
  | { kind: "unblock"; listingId: string; buyerId: string }
  | { kind: "sold"; listingId: string }
  | { kind: "release"; listingId: string };

interface ProposalsResponse {
  items: ApiProposal[];
  total: number;
  totalPages: number;
}

export default function ProposalsClient() {
  const x = useT2();
  const queryClient = useQueryClient();
  const { status: sessionStatus } = useSession();

  const [box, setBox] = useState<"sent" | "received">("received");
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(1);
  const [declineTarget, setDeclineTarget] = useState<ApiProposal | null>(null);
  const [acceptTarget, setAcceptTarget] = useState<ApiProposal | null>(null);

  const {
    data,
    isFetching: loading,
    isError: loadError,
    error: loadErr,
    refetch,
  } = useQuery({
    queryKey: ["proposals", box, TAB_STATUS[tab], page],
    queryFn: () =>
      apiGet<ProposalsResponse>(
        `/api/proposals?box=${box}&status=${TAB_STATUS[tab]}&page=${page}&perPage=${PER_PAGE}`,
      ),
    enabled: sessionStatus === "authenticated",
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const actMutation = useMutation({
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
          action.kind === "reject"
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
      const row =
        action.kind === "accept" || action.kind === "reject"
          ? items.find((p) => p.id === action.proposalId)
          : items.find((p) => p.listingId === action.listingId);
      if (row) {
        const params = {
          item_id: row.listingId,
          module: row.listingModule,
          category: row.listingCategoryKey,
          area_slug: row.listingAreaSlug,
          offer_price: row.offerPrice,
          asking_price: row.listingPrice,
          value: row.offerPrice,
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
          trackEvent("sale_completed", {
            ...params,
            actor_role: box === "received" ? "seller" : "buyer",
          });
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
            : action.kind === "sold"
              ? x("বিক্রি সম্পন্ন", "Marked as sold")
              : x("রিজার্ভ ছেড়ে দেওয়া হয়েছে", "Reservation released"),
      );
      setDeclineTarget(null);
      setAcceptTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["proposals"] });
      void queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
    onError: (e) => {
      toast.error(e.message || x("কাজটি হয়নি", "Action failed"));
    },
  });
  const acting = actMutation.isPending;

  const onAct = (action: Action) => {
    if (action.kind === "accept" && action.sellerShareContact === undefined) {
      const target = items.find((p) => p.id === action.proposalId);
      if (target) {
        setAcceptTarget(target);
        return;
      }
    }
    actMutation.mutate(action);
  };

  // Guest: only the sign-in screen, no tabs or page UI at all.
  if (sessionStatus === "unauthenticated" || (loadError && isUnauthorized(loadErr))) {
    return (
      <div className="container py-10">
        <SignInRequired
          nextPath="/proposals"
          icon="Handshake"
          text={[
            "প্রস্তাব দেখতে সাইন ইন করা থাকতে হবে।",
            "You need to be signed in to see your proposals.",
          ]}
        />
      </div>
    );
  }
  if (sessionStatus === "loading") {
    return (
      <div className="container py-6">
        <SkeletonList rows={4} avatar label={x("প্রস্তাব লোড হচ্ছে", "Loading proposals")} />
      </div>
    );
  }

  return (
    <div className="container py-4 md:py-6">
      <div>
      <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-3">
        {x("প্রস্তাব", "Proposals")}
      </h1>
      <div className="mb-3">
        <Segmented
          items={[x("আমার কাছে এসেছে", "Received"), x("আমি পাঠিয়েছি", "Sent")]}
          active={box === "received" ? 0 : 1}
          onChange={(i) => {
            setBox(i === 0 ? "received" : "sent");
            setTab(0);
            setPage(1);
          }}
        />
      </div>
      <div
        className="flex flex-wrap border-b border-line"
        role="tablist"
      >
        {[
          x("অপেক্ষমাণ", "Pending"),
          x("গৃহীত", "Accepted"),
          x("আমার জন্য রিজার্ভড", "Reserved for me"),
          x("পূর্ববর্তী", "Past"),
        ].map((label, i) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={tab === i}
            onClick={() => {
              setTab(i);
              setPage(1);
            }}
            className={`h-11 px-3 sm:px-4 text-[15px] font-medium whitespace-nowrap border-b-2 -mb-px cursor-pointer ${
              tab === i
                ? "border-accent text-accent"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4">
        {loading ? (
          <SkeletonList
            rows={4}
            avatar
            label={x("প্রস্তাব লোড হচ্ছে", "Loading proposals")}
          />
        ) : loadError && isUnauthorized(loadErr) ? (
          <SignInRequired
            nextPath="/proposals"
            icon="Handshake"
            text={[
              "প্রস্তাব দেখতে সাইন ইন করা থাকতে হবে।",
              "You need to be signed in to see your proposals.",
            ]}
          />
        ) : loadError ? (
          <Empty
            icon="TriangleAlert"
            title={x("প্রস্তাব লোড হয়নি", "Proposals did not load")}
            text={x("আবার চেষ্টা করুন।", "Please try again.")}
            action={
              <Btn size="sm" v="secondary" onClick={() => void refetch()}>
                {x("আবার চেষ্টা", "Retry")}
              </Btn>
            }
          />
        ) : items.length === 0 ? (
          <Empty
            icon="Handshake"
            title={x("এখানে কিছু নেই", "Nothing here")}
            text={x(
              "এই তালিকায় এখন কোনো প্রস্তাব নেই।",
              "There are no proposals in this list yet.",
            )}
            action={
              box === "sent" ? (
                <LinkBtn href="/listings" icon="BookOpen">
                  {x("বই দেখুন", "Browse books")}
                </LinkBtn>
              ) : (
                <LinkBtn href="/my-listings" icon="BookOpen">
                  {x("আমার বিজ্ঞাপন দেখুন", "View my listings")}
                </LinkBtn>
              )
            }
          />
        ) : (
          items.map((p) => (
            <ProposalRow
              key={p.id}
              p={p}
              box={box}
              onAct={onAct}
              onDecline={setDeclineTarget}
              onUnblock={(row) =>
                onAct({
                  kind: "unblock",
                  listingId: row.listingId,
                  buyerId: row.buyerId,
                })
              }
              acting={acting}
            />
          ))
        )}
      </div>

      {acceptTarget && (
        <AcceptProposalModal
          buyerName={acceptTarget.buyerName ?? x("ক্রেতা", "Buyer")}
          buyerImage={acceptTarget.buyerImage}
          acting={acting}
          onClose={() => setAcceptTarget(null)}
          onConfirm={(sellerNote, sellerShareContact) =>
            actMutation.mutate({
              kind: "accept",
              proposalId: acceptTarget.id,
              sellerNote,
              sellerShareContact,
            })
          }
        />
      )}

      {declineTarget && (
        <DeclineProposalModal
          buyerName={declineTarget.buyerName ?? x("ক্রেতা", "Buyer")}
          acting={acting}
          onClose={() => setDeclineTarget(null)}
          onConfirm={(reason, block) =>
            onAct({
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

      
      </div>
    </div>
  );
}
