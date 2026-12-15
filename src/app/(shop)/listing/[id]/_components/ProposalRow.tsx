"use client";

// HatBodol — one received-proposal row on the listing detail page.
// Split out of ListingDetail.tsx; behaviour unchanged.

import { Avatar, Btn, Money } from "@/components/ui";
import type { ApiProposalMini } from "@/lib/shop";
import type { ListingDetailState } from "./useListingDetail";

export interface ProposalRowProps {
  p: ApiProposalMini;
  x: ListingDetailState["x"];
  status: string;
  acting: boolean;
  actOnProposal: ListingDetailState["actOnProposal"];
  setDeclineTarget: ListingDetailState["setDeclineTarget"];
  unblockMutation: ListingDetailState["unblockMutation"];
}

export default function ProposalRow({
  p,
  x,
  status,
  acting,
  actOnProposal,
  setDeclineTarget,
  unblockMutation,
}: ProposalRowProps) {
  return (
    <div
      key={p.id}
      className="flex items-center gap-2 p-2 rounded-lg border border-line"
    >
      <Avatar n={p.buyerFirstName ?? p.buyerName ?? "?"} s={30} img={p.buyerImage} />
      <div className="flex-1 text-[14px] min-w-0">
        <b>{p.buyerFirstName ?? p.buyerName ?? x("ক্রেতা", "Buyer")}</b>
        {" · "}<Money v={p.offerPrice} />
        <div className="text-[12px] text-muted truncate">
          {p.note} · {p.meetupPoint} · {p.preferredTime}
        </div>
        {p.status === "DECLINED" && p.declineReason && (
          <div className="text-[12px] text-muted">
            {x("কারণ", "Reason")}: {p.declineReason}
          </div>
        )}
        {p.buyerBlocked && (
          <div className="text-[12px] text-bad">
            {x("এই লিস্টিংয়ে ব্লক করা", "Blocked on this listing")}
          </div>
        )}
      </div>
      {p.status === "PENDING" && status === "active" && (
        <span className="flex gap-1.5">
          <Btn
            size="sm"
            st={acting ? "disabled" : "default"}
            onClick={() => actOnProposal(p.id, "accept")}
          >
            {x("রিজার্ভ", "Reserve")}
          </Btn>
          <Btn
            size="sm"
            v="ghost"
            st={acting ? "disabled" : "default"}
            onClick={() =>
              setDeclineTarget({
                proposalId: p.id,
                buyerName:
                  p.buyerFirstName ?? p.buyerName ?? x("ক্রেতা", "Buyer"),
              })
            }
          >
            {x("অগ্রাহ্য", "Decline")}
          </Btn>
        </span>
      )}
      {p.status !== "PENDING" && (
        <span className="text-[12px] text-muted">
          {p.status === "RESERVED"
            ? x("রিজার্ভড", "Reserved")
            : p.status === "ACCEPTED"
              ? x("গৃহীত", "Accepted")
              : p.status === "DONE"
                ? x("সম্পন্ন", "Done")
                : p.status === "DECLINED"
                  ? x("প্রত্যাখ্যাত", "Declined")
                  : x("ছেড়ে দেওয়া", "Released")}
        </span>
      )}
      {p.buyerBlocked && (
        <Btn
          size="sm"
          v="secondary"
          st={unblockMutation.isPending ? "disabled" : "default"}
          onClick={() => unblockMutation.mutate(p.buyerId)}
        >
          {x("ব্লক তুলুন", "Unblock")}
        </Btn>
      )}
    </div>
  );
}
