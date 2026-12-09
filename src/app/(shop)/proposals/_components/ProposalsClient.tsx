// HatBodol — proposals, wired to the real database.
// Two boxes (sent / received) and four status tabs. Accepting a
// proposal reserves exactly that buyer for 72 hours.

"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Icon, Pagination, Segmented, Tabs } from "@/components/ui";
import type { ApiProposal } from "@/lib/shop";
import ProposalRow from "./ProposalRow";

const TAB_STATUS = ["PENDING", "ACCEPTED", "RESERVED", "past"];
const PER_PAGE = 10;

type Action =
  | { kind: "accept"; proposalId: string }
  | { kind: "reject"; proposalId: string }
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
  const [box, setBox] = useState<"sent" | "received">("received");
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
    queryKey: ["proposals", box, TAB_STATUS[tab], page],
    queryFn: () =>
      apiGet<ProposalsResponse>(
        `/api/proposals?box=${box}&status=${TAB_STATUS[tab]}&page=${page}&perPage=${PER_PAGE}`,
      ),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const actMutation = useMutation({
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
              : x("রিজার্ভ ছেড়ে দেওয়া হয়েছে", "Reservation released"),
      );
      void queryClient.invalidateQueries({ queryKey: ["proposals"] });
      void queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
    onError: (e) => {
      setToast(e.message || x("কাজটি হয়নি", "Action failed"));
    },
  });
  const acting = actMutation.isPending;

  const onAct = (action: Action) => {
    actMutation.mutate(action);
  };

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
      <Tabs
        items={[
          x("অপেক্ষমাণ", "Pending"),
          x("গৃহীত", "Accepted"),
          x("আমার জন্য রিজার্ভড", "Reserved for me"),
          x("পূর্ববর্তী", "Past"),
        ]}
        active={tab}
        onChange={(i) => {
          setTab(i);
          setPage(1);
        }}
      />

      <div className="mt-4 grid gap-4">
        {loading ? (
          <div className="text-[14px] text-muted py-10 text-center">
            {x("লোড হচ্ছে", "Loading")}
          </div>
        ) : loadError ? (
          <div className="border border-dashed border-line rounded-lg p-10 text-center bg-surface">
            <div className="font-serif font-bold text-[17px]">
              {x("তালিকা লোড হয়নি", "Listings did not load")}
            </div>
            <p className="text-[14px] text-muted">
              {x("আবার চেষ্টা করুন।", "Please try again.")}
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="border border-dashed border-line rounded-lg p-10 text-center grid gap-2 justify-items-center bg-surface">
            <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
              <Icon n="Handshake" s={24} />
            </span>
            <div className="font-serif font-bold text-[17px]">
              {x("এখানে কিছু নেই", "Nothing here")}
            </div>
            <p className="text-[14px] text-muted max-w-sm">
              {x(
                "এই তালিকায় এখন কোনো প্রস্তাব নেই।",
                "There are no proposals in this list yet.",
              )}
            </p>
          </div>
        ) : (
          items.map((p) => (
            <ProposalRow key={p.id} p={p} box={box} onAct={onAct} acting={acting} />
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
