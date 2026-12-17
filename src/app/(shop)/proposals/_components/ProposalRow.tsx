// HatBadal — one proposal row. The direction depends on the box:
// "sent" shows what I offered and, once accepted, the seller's
// contact; "received" shows the buyer and lets the seller accept
// (reserves the buyer for 72h) or decline.

"use client";

import Link from "next/link";
import { formatLocation } from "@/lib/location-display";
import { useEffect, useState } from "react";
import { useT2, useLang } from "@/lib/i18n";
import {
  Avatar,
  Banner,
  Btn,
  Countdown,
  Icon,
  Money,
  Stepper,
  PhoneVerifiedBadge,
} from "@/components/ui";
import { hoursLeftUntil, relativeTime, type ApiProposal } from "@/lib/shop";
import StatusBadge from "./StatusBadge";
import FramedImage, { ImageFrame } from "@/components/FramedImage";
import ContactCard from "@/components/proposals/ContactCard";
import { formatSoldWait } from "@/lib/sold-mark";
import { ModuleCover } from "@/components/ui/BookCover";

export default function ProposalRow({
  p,
  box,
  onAct,
  onDecline,
  onUnblock,
  acting,
}: {
  p: ApiProposal;
  box: "sent" | "received";
  onAct: (
    action:
      | { kind: "accept"; proposalId: string }
      | { kind: "sold"; listingId: string }
      | { kind: "release"; listingId: string },
  ) => void;
  onDecline: (p: ApiProposal) => void;
  onUnblock: (p: ApiProposal) => void;
  acting: boolean;
}) {
  const x = useT2();
  const lang = useLang();
  const accepted = p.status === "ACCEPTED" || p.status === "RESERVED";
  const isPast = ["DONE", "DECLINED", "RELEASED"].includes(p.status);
  const left = hoursLeftUntil(p.reservedUntil);
  const otherName =
    box === "sent" ? (p.sellerName ?? x("বিক্রেতা", "Seller")) : (p.buyerName ?? x("ক্রেতা", "Buyer"));
  const otherImage = box === "sent" ? p.sellerImage : p.buyerImage;
  const otherId = box === "sent" ? p.sellerId : p.buyerId;
  // Buyer sold-mark lock: tick once a minute so the remaining time
  // counts down and the button unlocks on its own. The seller
  // (received box) is never locked.
  const [now, setNow] = useState(() => Date.now());
  const unlockMs = p.buyerSoldUnlockAt
    ? new Date(p.buyerSoldUnlockAt).getTime()
    : null;
  const buyerLocked =
    box === "sent" && unlockMs !== null && now < unlockMs;
  useEffect(() => {
    if (!buyerLocked) return;
    const t = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, [buyerLocked]);

  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
      <div className="flex gap-3">
        <div className="relative w-20 shrink-0">
          {p.listingCoverUrl ? (
            <FramedImage src={p.listingCoverUrl} alt="" sizes="80px" className="rounded" hoverZoom />
          ) : (
            <ImageFrame className="rounded">
              <ModuleCover module={p.listingModule} title={p.listingTitle} small />
            </ImageFrame>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <Link
            href={`/listing/${p.listingSlug}`}
            className="font-semibold text-[15px] hover:text-accent line-clamp-1"
          >
            {p.listingTitle}
          </Link>
          <div className="text-[13px] text-muted">
            <Link href={`/user/${otherId}`} className="hover:text-accent font-medium">
              {otherName}
            </Link>{" "}
            · <Money v={p.offerPrice} />
            {" · "}
            {relativeTime(p.createdAt, lang)}
          </div>
        </div>
        <StatusBadge status={p.status} />
      </div>

      <div className="flex items-center gap-2 text-[14px] bg-surface2 rounded-[6px] p-2">
        <Avatar n={otherName} s={28} img={otherImage} />
        <span className="flex-1">“{p.note}”</span>
      </div>

      <div className="flex gap-3 text-[13px] text-muted flex-wrap">
        {p.listingAreaBn && (
          <span className="inline-flex gap-1 items-center min-w-0">
            <Icon n="MapPin" s={14} />
            <span className="truncate">
              {formatLocation(
                {
                  areaBn: p.listingAreaBn,
                  areaEn: p.listingAreaEn,
                  upazilaBn: p.listingUpazilaBn ?? null,
                  upazilaEn: p.listingUpazilaEn ?? null,
                  districtBn: null,
                  districtEn: null,
                },
                lang,
              )}
            </span>
          </span>
        )}
        <span className="inline-flex gap-1 items-center">
          <Icon n="MapPin" s={14} />
          {p.meetupPoint}
        </span>
        <span className="inline-flex gap-1 items-center">
          <Icon n="Clock" s={14} />
          {p.preferredTime}
        </span>
        <span className="inline-flex gap-1 items-center">
          <PhoneVerifiedBadge verified={box === "sent" ? p.sellerPhoneVerified : p.buyerPhoneVerified} />
        </span>
      </div>

      {p.status === "DECLINED" && p.declineReason && (
        <p className="text-[13px] text-muted">
          {x("প্রত্যাখ্যানের কারণ", "Decline reason")}: {p.declineReason}
        </p>
      )}

      {box === "received" && p.buyerBlocked && (
        <div className="flex items-center gap-2 text-[13px]">
          <span className="text-bad">
            {x("এই লিস্টিংয়ে ব্লক করা", "Blocked on this listing")}
          </span>
          <Btn
            size="sm"
            v="secondary"
            st={acting ? "disabled" : "default"}
            onClick={() => onUnblock(p)}
          >
            {x("ব্লক তুলুন", "Unblock")}
          </Btn>
        </div>
      )}

      {accepted ? (
        <>
          <Stepper step={p.status === "RESERVED" ? 3 : 2} />
          {p.status === "RESERVED" && p.reservedUntil && (
            <Countdown h={left.h} m={left.m} warn />
          )}
          <ContactCard
            userId={otherId}
            name={otherName}
            image={otherImage}
            phone={
              box === "sent" ? p.sellerPhone : (p.contact ?? p.buyerPhone)
            }
            note={box === "sent" ? p.sellerNote : p.note}
            meetupPoint={p.meetupPoint}
            preferredTime={p.preferredTime}
            roleLabel={
              box === "sent"
                ? x("বিক্রেতার যোগাযোগ", "Seller contact")
                : x("ক্রেতার যোগাযোগ", "Buyer contact")
            }
            phoneHiddenReason={
              box === "sent" && !p.sellerShareContact
                ? "not_shared"
                : "no_phone"
            }
          />
          {p.status === "RESERVED" && (
            <div className="flex gap-2">
              <Btn
                size="sm"
                icon="BadgeCheck"
                st={acting || buyerLocked ? "disabled" : "default"}
                onClick={() =>
                  !buyerLocked &&
                  onAct({ kind: "sold", listingId: p.listingId })
                }
              >
                {x("বিক্রি সম্পন্ন", "Mark as sold")}
              </Btn>
              {buyerLocked && unlockMs !== null && (
                <span className="text-[13px] text-muted self-center">
                  {x(
                    `আরও ${formatSoldWait(unlockMs - now, "bn")} পরে বিক্রি সম্পন্ন করতে পারবেন`,
                    `You can mark this sold in ${formatSoldWait(unlockMs - now, "en")}`,
                  )}
                </span>
              )}
              {box === "received" && (
                <Btn
                  size="sm"
                  v="secondary"
                  st={acting ? "disabled" : "default"}
                  onClick={() => onAct({ kind: "release", listingId: p.listingId })}
                >
                  {x("রিলিজ", "Release")}
                </Btn>
              )}
            </div>
          )}
        </>
      ) : isPast ? (
        <Banner t="ok" icon="BadgeCheck">
          {p.status === "DONE"
            ? x("লেনদেন সম্পন্ন হয়েছে।", "This deal was completed.")
            : p.status === "DECLINED"
              ? x("প্রস্তাবটি গৃহীত হয়নি।", "This proposal was not accepted.")
              : x("রিজার্ভ ছেড়ে দেওয়া হয়েছে।", "The reservation was released.")}
        </Banner>
      ) : box === "received" ? (
        <div className="flex gap-2">
          <Btn
            size="sm"
            icon="Lock"
            st={acting ? "disabled" : "default"}
            onClick={() => onAct({ kind: "accept", proposalId: p.id })}
          >
            {x("রিজার্ভ করুন", "Reserve")}
          </Btn>
          <Btn
            size="sm"
            v="secondary"
            icon="Check"
            st={acting ? "disabled" : "default"}
            onClick={() => onAct({ kind: "accept", proposalId: p.id })}
          >
            {x("গ্রহণ করুন", "Accept")}
          </Btn>
          <Btn
            size="sm"
            v="ghost"
            st={acting ? "disabled" : "default"}
            onClick={() => onDecline(p)}
          >
            {x("অগ্রাহ্য", "Decline")}
          </Btn>
        </div>
      ) : (
        <p className="text-[13px] text-muted">
          {x("বিক্রেতার উত্তরের অপেক্ষায় আছেন।", "Waiting for the seller's reply.")}
        </p>
      )}
    </div>
  );
}
