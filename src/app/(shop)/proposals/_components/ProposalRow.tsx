"use client";

import Link from "next/link";
import { useT2, useLang, num } from "@/lib/i18n";
import { getListing, type Proposal } from "@/lib/data";
import {
  Avatar,
  Banner,
  Book,
  Btn,
  Countdown,
  Icon,
  Stepper,
  Verif,
} from "@/components/ui";
import StatusBadge from "./StatusBadge";
import MeetupPlan from "./MeetupPlan";

export default function ProposalRow({
  p,
  onAct,
}: {
  p: Proposal;
  onAct: (id: string, next: Proposal["status"], msg: string) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const listing = getListing(p.listingId)!;
  const accepted = p.status === "accepted" || p.status === "reserved";

  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
      <div className="flex gap-3">
        <div className="w-16 h-12 rounded overflow-hidden shrink-0">
          <Book title="" i={listing.i} small />
        </div>
        <div className="flex-1 min-w-0">
          <Link
            href={`/listing/${listing.id}`}
            className="font-semibold text-[15px] hover:text-accent line-clamp-1"
          >
            {listing.t}
          </Link>
          <div className="text-[13px] text-muted">
            {x(p.buyer[0], p.buyer[1])} · ৳
            {lang === "bn" ? num(p.offer, "bn") : p.offer}
          </div>
        </div>
        <StatusBadge status={p.status} />
      </div>

      <div className="flex items-center gap-2 text-[14px] bg-surface2 rounded-[6px] p-2">
        <Avatar n={x(p.buyer[0], p.buyer[1])} s={28} />
        <span className="flex-1">“{x(p.note[0], p.note[1])}”</span>
      </div>

      <div className="flex gap-3 text-[13px] text-muted flex-wrap">
        <span className="inline-flex gap-1 items-center">
          <Icon n="MapPin" s={14} />
          {x(p.place[0], p.place[1])}
        </span>
        <span className="inline-flex gap-1 items-center">
          <Icon n="Clock" s={14} />
          {x(p.time[0], p.time[1])}
        </span>
        <span className="inline-flex gap-1 items-center">
          <Verif lv={1} />
        </span>
      </div>

      {accepted ? (
        <>
          <Stepper step={p.status === "reserved" ? 3 : 2} />
          <Countdown
            h={p.status === "reserved" ? 18 : 61}
            m={40}
            warn={p.status === "reserved"}
          />
          <Banner
            t="ok"
            icon="Phone"
            title={x("বিক্রেতার যোগাযোগ", "Seller contact")}
          >
            01711-XXXXXX · “
            {x("লাইব্রেরিতে এসে ফোন দিয়েন", "Call me when at Library")}”
          </Banner>
          <MeetupPlan />
        </>
      ) : p.status === "past" ? (
        <Banner t="ok" icon="BadgeCheck">
          {x("লেনদেন সম্পন্ন হয়েছে।", "This deal was completed.")}
        </Banner>
      ) : (
        <div className="flex gap-2">
          <Btn
            size="sm"
            icon="Lock"
            onClick={() =>
              onAct(p.id, "reserved", x("রিজার্ভ করা হয়েছে", "Reserved"))
            }
          >
            {x("রিজার্ভ করুন", "Reserve")}
          </Btn>
          <Btn
            size="sm"
            v="secondary"
            icon="Check"
            onClick={() =>
              onAct(p.id, "accepted", x("প্রস্তাব গৃহীত", "Proposal accepted"))
            }
          >
            {x("গ্রহণ করুন", "Accept")}
          </Btn>
          <Btn
            size="sm"
            v="ghost"
            onClick={() =>
              onAct(p.id, "past", x("প্রস্তাব প্রত্যাখ্যান", "Proposal declined"))
            }
          >
            {x("অগ্রাহ্য", "Decline")}
          </Btn>
        </div>
      )}
    </div>
  );
}
