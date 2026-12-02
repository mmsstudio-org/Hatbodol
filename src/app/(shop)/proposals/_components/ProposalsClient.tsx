"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT2, useLang, num } from "@/lib/i18n";
import { PROPOSALS, getListing, type Proposal } from "@/lib/data";
import {
  Avatar,
  Badge,
  Banner,
  Book,
  Btn,
  Countdown,
  Icon,
  Stepper,
  Tabs,
  Verif,
} from "@/components/ui";

const TAB_STATUS: Proposal["status"][] = [
  "pending",
  "accepted",
  "reserved",
  "past",
];

export default function ProposalsClient() {
  const x = useT2();
  const [tab, setTab] = useState(0);
  const [items, setItems] = useState<Proposal[]>(PROPOSALS);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const status = TAB_STATUS[tab];
  const list = items.filter((p) => p.status === status);
  const count = (s: Proposal["status"]) =>
    items.filter((p) => p.status === s).length;

  const act = (id: string, next: Proposal["status"], msg: string) => {
    setItems((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: next } : p)),
    );
    setToast(msg);
  };

  return (
    <div className="container py-4 md:py-6">
      <div className="max-w-[920px]">
      <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-3">
        {x("প্রস্তাব", "Proposals")}
      </h1>
      <Tabs
        items={[
          x("অপেক্ষমাণ", "Pending"),
          x("গৃহীত", "Accepted"),
          x("আমার জন্য রিজার্ভড", "Reserved for me"),
          x("পূর্ববর্তী", "Past"),
        ]}
        active={tab}
        onChange={setTab}
        counts={[
          count("pending"),
          count("accepted"),
          count("reserved"),
          count("past"),
        ]}
      />

      <div className="mt-4 grid gap-4">
        {list.length === 0 ? (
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
          list.map((p) => (
            <ProposalRow
              key={p.id}
              p={p}
              onAct={act}
            />
          ))
        )}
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

function ProposalRow({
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
          <Countdown h={p.status === "reserved" ? 18 : 61} m={40} warn={p.status === "reserved"} />
          <Banner t="ok" icon="Phone" title={x("বিক্রেতার যোগাযোগ", "Seller contact")}>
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
              onAct(
                p.id,
                "reserved",
                x("রিজার্ভ করা হয়েছে", "Reserved"),
              )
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

function StatusBadge({ status }: { status: Proposal["status"] }) {
  const x = useT2();
  const map: Record<
    Proposal["status"],
    { t: "info" | "ok" | "warn" | "mute"; label: [string, string] }
  > = {
    pending: { t: "info", label: ["অপেক্ষমাণ", "Pending"] },
    accepted: { t: "ok", label: ["গৃহীত", "Accepted"] },
    reserved: { t: "warn", label: ["রিজার্ভড", "Reserved"] },
    past: { t: "mute", label: ["সম্পন্ন", "Completed"] },
  };
  const m = map[status];
  return <Badge t={m.t}>{x(m.label[0], m.label[1])}</Badge>;
}

function MeetupPlan() {
  const x = useT2();
  const rows: [string, string][] = [
    [x("সময়", "Time"), x("কাল বিকাল ৪টা", "Tomorrow 4pm")],
    [x("স্থান", "Place"), x("লাইব্রেরি, বাউ ক্যাম্পাস", "Library, BAU Campus")],
    [x("বিক্রেতা", "Seller"), x("তানজিলা (স্তর ১)", "Tanzila (L1)")],
    [x("ক্রেতা", "Buyer"), x("রাফি", "Rafi")],
  ];
  return (
    <div className="bg-surface2 rounded-lg p-3 grid gap-2">
      <div className="flex items-center gap-2 font-semibold">
        <Icon n="MapPinned" c="text-accent" />
        {x("সাক্ষাতের পরিকল্পনা", "Meetup Plan")}
      </div>
      {rows.map(([l, v]) => (
        <div key={l} className="flex justify-between text-[14px]">
          <span className="text-muted">{l}</span>
          <span className="font-medium">{v}</span>
        </div>
      ))}
      <div className="flex gap-2">
        <Btn size="sm" v="secondary" icon="Share2">
          {x("বন্ধুর সাথে শেয়ার", "Share")}
        </Btn>
        <Btn size="sm" v="secondary" icon="Phone">
          999
        </Btn>
      </div>
      <Banner t="bad">
        {x(
          "অগ্রিম টাকা দেবেন না। বই দেখে, নগদে দিন।",
          "Do not pay in advance. Inspect the book, pay cash.",
        )}
      </Banner>
    </div>
  );
}