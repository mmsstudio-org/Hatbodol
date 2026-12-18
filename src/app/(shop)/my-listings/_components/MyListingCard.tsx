// HatBadal — one of my listings, with the real proposals on it and
// the seller actions: reserve a buyer, mark sold, release, reactivate.

"use client";

import Link from "next/link";
import { useLang, useT2, num } from "@/lib/i18n";
import {
  Avatar,
  Banner,
  Btn,
  Countdown,
  Money,
  Status,
} from "@/components/ui";
import {
  hoursLeftUntil,
  type ApiListingCard,
  type ApiProposalMini,
} from "@/lib/shop";
import { formatLocation } from "@/lib/location-display";
import FramedImage, { ImageFrame } from "@/components/FramedImage";
import { ModuleCover } from "@/components/ui/BookCover";
import ContactCard from "@/components/proposals/ContactCard";
import { SoldRevertExpiredNote } from "@/components/listings/RevertSoldModal";

export type MyListingItem = ApiListingCard & {
  reservedUntil: string | null;
  reservedProposal: ApiProposalMini | null;
  proposals: ApiProposalMini[];
  soldMarkedByBuyer?: boolean;
  soldRevertDeadline?: string | null;
  soldRevertExpired?: boolean;
  reservedBuyerBlocked?: boolean;
};

export default function MyListingCard({
  item,
  onAction,
  onDecline,
  onUnblock,
  onRevertSold,
  onCloseListing,
  acting,
}: {
  item: MyListingItem;
  onAction: (
    action:
      | { kind: "sold"; listingId: string }
      | { kind: "release"; listingId: string }
      | { kind: "reactivate"; listingId: string }
      | { kind: "accept"; proposalId: string },
  ) => void;
  onDecline: (proposal: ApiProposalMini) => void;
  onUnblock: (listingId: string, buyerId: string) => void;
  onRevertSold: (item: MyListingItem) => void;
  onCloseListing: (item: MyListingItem) => void;
  acting: boolean;
}) {
  const x = useT2();
  const lang = useLang();
  const tab = item.status;
  const left = hoursLeftUntil(item.reservedUntil);
  const pending = item.proposals.filter((p) => p.status === "PENDING");
  const blockedBuyers = [
    ...new Map(
      item.proposals
        .filter((p) => p.buyerBlocked)
        .map((p) => [p.buyerId, p] as const),
    ).values(),
  ];

  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
      <div className="flex gap-3">
        <div className="relative w-24 shrink-0">
          {item.coverUrl ? (
            <FramedImage src={item.coverUrl} alt="" sizes="96px" className="rounded" hoverZoom />
          ) : (
            <ImageFrame className="rounded">
              <ModuleCover module={item.module} title={item.title} small />
            </ImageFrame>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <Link
            href={`/listing/${item.slug}`}
            className="font-semibold text-[15px] hover:text-accent line-clamp-1"
          >
            {item.title}
          </Link>
          <div className="text-[13px] text-muted">
            <Money v={item.price} /> ·{" "}
            {formatLocation(item, lang)}
          </div>
        </div>
        <Status k={tab === "assumed_sold" ? "expired" : tab} />
      </div>

      {tab === "active" && (
        <>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/my-listings/${item.id}/resubmit`}
              className="inline-flex w-fit items-center gap-2 h-11 px-4 rounded-[6px] border border-line bg-surface font-semibold hover:border-accent"
            >
              {x("সম্পাদনা করুন", "Edit listing")}
            </Link>
            <Btn
              size="sm"
              v="secondary"
              st={acting ? "disabled" : "default"}
              onClick={() => onCloseListing(item)}
            >
              {x("সরিয়ে ফেলুন", "Close listing")}
            </Btn>
          </div>
          <div className="text-[13px] text-muted">
            {lang === "bn"
              ? `${num(item.proposals.length, "bn")}টি প্রস্তাব`
              : `${item.proposals.length} proposals`}
          </div>
          {pending.length === 0 && (
            <div className="text-[13px] text-muted">
              {x("এখনো কোনো প্রস্তাব আসেনি।", "No proposals yet.")}
            </div>
          )}
          {pending.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-2 p-2 rounded-lg border border-line"
            >
              <Avatar n={p.buyerFirstName ?? p.buyerName ?? "?"} s={30} img={p.buyerImage} />
              <div className="flex-1 text-[14px] min-w-0">
                <b>{p.buyerFirstName ?? p.buyerName ?? x("ক্রেতা", "Buyer")}</b>
                {" · "}<Money v={p.offerPrice} />
                <div className="text-[12px] text-muted truncate">
                  {p.note} · {p.meetupPoint}
                </div>
              </div>
              <span className="flex gap-1.5">
                <Btn
                  size="sm"
                  st={acting ? "disabled" : "default"}
                  onClick={() => onAction({ kind: "accept", proposalId: p.id })}
                >
                  {x("রিজার্ভ", "Reserve")}
                </Btn>
                <Btn
                  size="sm"
                  v="ghost"
                  st={acting ? "disabled" : "default"}
                  onClick={() => onDecline(p)}
                >
                  {x("অগ্রাহ্য", "Decline")}
                </Btn>
              </span>
            </div>
          ))}
          <div className="text-[12px] text-muted">
            {x(
              "একটি পণ্যে শুধু একজনকে রিজার্ভ করা যায়।",
              "Only one buyer can be reserved per product.",
            )}
          </div>
          {blockedBuyers.map((p) => (
            <div
              key={p.buyerId}
              className="flex items-center gap-2 p-2 rounded-lg border border-line"
            >
              <Avatar
                n={p.buyerFirstName ?? p.buyerName ?? "?"}
                s={30}
                img={p.buyerImage}
              />
              <div className="flex-1 text-[14px] min-w-0">
                <b>{p.buyerFirstName ?? p.buyerName ?? x("ক্রেতা", "Buyer")}</b>
                <div className="text-[12px] text-bad">
                  {x("এই লিস্টিংয়ে ব্লক করা", "Blocked on this listing")}
                </div>
              </div>
              <Btn
                size="sm"
                v="secondary"
                st={acting ? "disabled" : "default"}
                onClick={() => onUnblock(item.id, p.buyerId)}
              >
                {x("ব্লক তুলুন", "Unblock")}
              </Btn>
            </div>
          ))}
        </>
      )}

      {tab === "reserved" && (
        <>
          <div className="text-[13px] text-muted">
            {x("রিজার্ভড", "Reserved for")}:{" "}
            {item.reservedProposal?.buyerFirstName ??
              item.reservedProposal?.buyerName ??
              ""}
          </div>
          <Countdown h={left.h} m={left.m} warn />
          {item.reservedProposal && (
            <ContactCard
              userId={item.reservedProposal.buyerId}
              name={
                item.reservedProposal.buyerFirstName ??
                item.reservedProposal.buyerName ??
                x("ক্রেতা", "Buyer")
              }
              image={item.reservedProposal.buyerImage}
              phone={
                item.reservedProposal.contact ??
                item.reservedProposal.buyerPhone
              }
              note={item.reservedProposal.note}
              meetupPoint={item.reservedProposal.meetupPoint}
              preferredTime={item.reservedProposal.preferredTime}
              roleLabel={x("ক্রেতার যোগাযোগ", "Buyer contact")}
              phoneHiddenReason="no_phone"
            />
          )}
          <div className="flex gap-2">
            <Btn
              size="sm"
              icon="BadgeCheck"
              st={acting ? "disabled" : "default"}
              onClick={() => onAction({ kind: "sold", listingId: item.id })}
            >
              {x("বিক্রি সম্পন্ন", "Mark as sold")}
            </Btn>
            <Btn
              size="sm"
              v="secondary"
              st={acting ? "disabled" : "default"}
              onClick={() => onAction({ kind: "release", listingId: item.id })}
            >
              {x("রিলিজ", "Release")}
            </Btn>
          </div>
        </>
      )}

      {tab === "sold" && (
        <div className="grid gap-2">
          <Banner t="ok" icon="BadgeCheck">
            {item.soldMarkedByBuyer
              ? x(
                  "ক্রেতা বিক্রি সম্পন্ন চিহ্নিত করেছেন। লেনদেন না হয়ে থাকলে বিক্রি ফিরিয়ে Active করতে পারেন।",
                  "The buyer marked this sold. If no deal happened, you can revert it to Active.",
                )
              : x("বিক্রি সম্পন্ন হয়েছে।", "This listing has been sold.")}
          </Banner>
          <Btn
            size="sm"
            v="secondary"
            icon="RotateCcw"
            st={acting || item.soldRevertExpired ? "disabled" : "default"}
            onClick={() => onRevertSold(item)}
          >
            {x("বিক্রি ফিরিয়ে Active করুন", "Revert sale to Active")}
          </Btn>
          {item.soldRevertExpired && <SoldRevertExpiredNote />}
        </div>
      )}

      {tab === "rejected" && (
        <div className="grid gap-2">
          <Banner
            t="bad"
            icon="CircleAlert"
            title={x("লিস্টিংটি অনুমোদিত হয়নি", "Listing was not approved")}
          >
            {item.reviewNote
              ? x(
                  `কারণ: ${item.reviewNote}`,
                  `Reason: ${item.reviewNote}`,
                )
              : x(
                  "কারণ জানানো হয়নি। তথ্য ঠিক করে আবার পাঠাতে পারেন।",
                  "No reason was given. You can fix the details and resubmit.",
                )}
          </Banner>
          <Link
            href={`/my-listings/${item.id}/resubmit`}
            className="inline-flex w-fit items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
          >
            {x("ঠিক করে আবার পাঠান", "Fix and resubmit")}
          </Link>
        </div>
      )}

      {tab === "review" && (
        <Banner t="info" icon="Hourglass">
          {x(
            "পর্যালোচনায় আছে, অনুমোদনের পর সক্রিয় হবে।",
            "Under review, goes active after approval.",
          )}
        </Banner>
      )}

      {tab === "hidden" && (
        <div className="grid gap-2">
          <Banner t="info" icon="EyeOff">
            {x(
              "লিস্টিংটি বন্ধ করা আছে, সবার তালিকায় নেই।",
              "This listing is closed and not in the public feed.",
            )}
          </Banner>
          <Btn
            size="sm"
            icon="RotateCcw"
            st={acting ? "disabled" : "default"}
            onClick={() => onAction({ kind: "reactivate", listingId: item.id })}
          >
            {x("আবার সক্রিয় করুন", "Reactivate")}
          </Btn>
        </div>
      )}

      {(tab === "assumed_sold" || tab === "expired") && (
        <div className="grid gap-2">
          <Banner t="warn" icon="CalendarX">
            {x(
              "৭২ ঘণ্টায় কোনো পদক্ষেপ নেওয়া হয়নি। ৭ দিনের মধ্যে আবার সক্রিয় করা যায়।",
              "No action in 72 hours. You can reactivate within 7 days.",
            )}
          </Banner>
          <Btn
            size="sm"
            icon="RotateCcw"
            st={acting ? "disabled" : "default"}
            onClick={() => onAction({ kind: "reactivate", listingId: item.id })}
          >
            {x("আবার সক্রিয় করুন", "Reactivate")}
          </Btn>
        </div>
      )}
    </div>
  );
}
