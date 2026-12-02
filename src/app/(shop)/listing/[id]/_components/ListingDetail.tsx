"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { LISTINGS, getListing } from "@/lib/data";
import { Banner, Btn, Icon, P, Price, Status } from "@/components/ui";
import ListingGallery from "./ListingGallery";
import ListingSpecs from "./ListingSpecs";
import SellerCard from "./SellerCard";
import ProposalModal from "./ProposalModal";
import ReportModal from "./ReportModal";
import SimilarListings from "./SimilarListings";

export default function ListingDetail({ id }: { id: string }) {
  const x = useT2();
  const d = getListing(id);

  const [slide, setSlide] = useState(0);
  const [fav, setFav] = useState(false);
  const [modal, setModal] = useState<null | "proposal" | "report">(null);
  const [toast, setToast] = useState<string | null>(null);
  const [offer, setOffer] = useState("");
  const [meetup, setMeetup] = useState(1);
  const [time, setTime] = useState("tomorrow-4");
  const [note, setNote] = useState("");
  const [contact, setContact] = useState("");
  const [reportReason, setReportReason] = useState(0);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  if (!d) {
    return (
      <div className="max-w-xl mx-auto p-6 text-center grid gap-3 justify-items-center py-24">
        <div className="font-serif font-bold text-[56px] text-accent">
          <P v={404} />
        </div>
        <p className="text-muted">
          {x(
            "বিজ্ঞাপনটি পাওয়া যায়নি, বা সরিয়ে নেওয়া হয়েছে।",
            "This listing was not found or has been removed.",
          )}
        </p>
        <Link
          href="/listings"
          className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
        >
          {x("বইয়ের তালিকায় ফিরুন", "Back to listings")}
        </Link>
      </div>
    );
  }

  const disabled = d.status === "sold" || d.status === "expired";
  const similar = LISTINGS.filter((l) => l.id !== d.id).slice(0, 4);

  const sendProposal = () => {
    setModal(null);
    setToast(x("প্রস্তাব পাঠানো হয়েছে", "Proposal sent"));
  };

  const submitReport = () => {
    setModal(null);
    setToast(x("রিপোর্ট জমা হয়েছে", "Report submitted"));
  };

  return (
    <div className="container py-4 md:py-6">
      <nav className="text-[13px] text-muted mb-3">
        <Link href="/listings" className="hover:text-accent">
          {x("বই", "Books")}
        </Link>
        <span> / {x(d.cat[0], d.cat[1])}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-8">
        <ListingGallery
          d={d}
          slide={slide}
          setSlide={setSlide}
          fav={fav}
          onToggleFav={() => setFav((v) => !v)}
        />

        {/* Info */}
        <div className="grid gap-4 content-start">
          <div className="flex gap-3 items-start">
            <div className="flex-1 min-w-0">
              <h1 className="font-serif font-bold text-[26px] md:text-[30px] leading-tight">
                {d.t}
              </h1>
              <div className="text-muted">{d.a}</div>
            </div>
            <Status k={d.status} />
          </div>

          <Price p={d.p} o={d.o} big />

          {d.status === "reserved" && (
            <Banner
              t="info"
              icon="Lock"
              title={x("অন্য কারো জন্য রিজার্ভ করা", "Reserved for someone else")}
            >
              {x(
                "৭২ ঘণ্টার মধ্যে বিক্রি না হলে আবার খুলে দেওয়া হতে পারে।",
                "May reopen if the deal does not complete within 72 hours.",
              )}
            </Banner>
          )}
          {d.status === "sold" && (
            <Banner t="info" icon="BadgeCheck">
              {x("বইটি বিক্রি হয়ে গেছে।", "This book has been sold.")}
            </Banner>
          )}

          <ListingSpecs d={d} />

          <SellerCard d={d} />

          <div className="lg:hidden bg-surface border border-line rounded-lg p-4">
            <h3 className="font-semibold mb-1">{x("বিবরণ", "Description")}</h3>
            <p className="text-[15px] text-muted">{x(d.desc[0], d.desc[1])}</p>
          </div>

          <div className="flex gap-2">
            <Btn
              size="lg"
              icon="Send"
              full
              st={disabled ? "disabled" : "default"}
              onClick={() => !disabled && setModal("proposal")}
            >
              {x("প্রস্তাব পাঠান", "Send proposal")}
            </Btn>
            <Btn
              size="lg"
              v="secondary"
              icon="Share2"
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(window.location.href).catch(() => {});
                }
                setToast(x("লিংক কপি হয়েছে", "Link copied"));
              }}
            >
              {x("শেয়ার", "Share")}
            </Btn>
          </div>

          <Banner title={x("নিরাপদ লেনদেন", "Safe dealing")}>
            {x(
              "নাম, ঠিকানা ও ফোন গ্রহণ করার আগে দেখানো হয় না। সামনা-সামনি দেখে নগদে লেনদেন করুন।",
              "Contact stays hidden until accepted. Meet in person and pay cash.",
            )}
          </Banner>

          <button
            type="button"
            onClick={() => setModal("report")}
            className="text-[13px] text-muted underline flex gap-1 items-center cursor-pointer"
          >
            <Icon n="Flag" s={14} />
            {x("এই বিজ্ঞাপন রিপোর্ট করুন", "Report this listing")}
          </button>
        </div>
      </div>

      {/* Similar */}
      <SimilarListings items={similar} />

      {/* Mobile sticky action could be added; inline button above is enough */}

      {modal === "proposal" && (
        <ProposalModal
          d={d}
          offer={offer}
          setOffer={setOffer}
          time={time}
          setTime={setTime}
          meetup={meetup}
          setMeetup={setMeetup}
          note={note}
          setNote={setNote}
          contact={contact}
          setContact={setContact}
          onClose={() => setModal(null)}
          onSend={sendProposal}
        />
      )}

      {modal === "report" && (
        <ReportModal
          reportReason={reportReason}
          setReportReason={setReportReason}
          onClose={() => setModal(null)}
          onSubmit={submitReport}
        />
      )}

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
