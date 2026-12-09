// HatBodol — listing detail, wired to the real database.
// States: Active / Reserved / Sold / own listing / under review.
// Buyers send proposals; the seller sees received proposals and can
// accept (reserves exactly one buyer for 72h) or decline. An accepted
// proposal reveals the seller's contact to that buyer only. The public
// view never shows a name, address or phone.

"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useT2, useLang } from "@/lib/i18n";
import {
  Avatar,
  Banner,
  Btn,
  Countdown,
  Icon,
  P,
  Price,
  Status,
} from "@/components/ui";
import {
  cardToL,
  hoursLeftUntil,
  relativeTime,
  type ApiListingDetail,
  type ApiProposalMini,
} from "@/lib/shop";
import ListingGallery from "./ListingGallery";
import ListingSpecs from "./ListingSpecs";
import SellerCard from "./SellerCard";
import ProposalModal from "./ProposalModal";
import ReportModal, { REPORT_REASONS } from "./ReportModal";
import SimilarListings from "./SimilarListings";

export default function ListingDetail({ id }: { id: string }) {
  const x = useT2();
  const lang = useLang();
  const { data: session } = useSession();
  const router = useRouter();

  const [detail, setDetail] = useState<ApiListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [slide, setSlide] = useState(0);
  const [fav, setFav] = useState(false);
  const [modal, setModal] = useState<null | "proposal" | "report">(null);
  const [toast, setToast] = useState<string | null>(null);
  const [offer, setOffer] = useState("");
  const [meetup, setMeetup] = useState(1);
  const [time, setTime] = useState("tomorrow-4");
  const [note, setNote] = useState("");
  const [contact, setContact] = useState("");
  const [sending, setSending] = useState(false);
  const [proposalError, setProposalError] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState(0);
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);
  const [acting, setActing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(() => {
    let cancelled = false;
    fetch(`/api/listings/${encodeURIComponent(id)}`)
      .then((res) => {
        if (res.status === 404) throw new Error("not-found");
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        setDetail((d as { listing: ApiListingDetail }).listing);
        setLoading(false);
        setNotFound(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setLoading(false);
        setNotFound((e as Error).message === "not-found");
        setDetail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => load(), [load, refreshKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const sendProposal = (meetupLabel: string, timeLabel: string, risk: boolean) => {
    if (!detail) return;
    setSending(true);
    setProposalError(null);
    fetch("/api/proposals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: detail.id,
        offerPrice: Number(offer) || 0,
        meetupPoint: meetupLabel,
        preferredTime: timeLabel,
        note,
        contact: contact.trim() || undefined,
        riskUnderstood: risk,
      }),
    })
      .then((res) =>
        res.json().then((d) => ({ ok: res.ok, data: d as { error?: string } })),
      )
      .then(({ ok, data }) => {
        setSending(false);
        if (!ok) {
          setProposalError(
            data.error ?? x("প্রস্তাব পাঠানো যায়নি", "Proposal could not be sent"),
          );
          return;
        }
        setModal(null);
        setToast(x("প্রস্তাব পাঠানো হয়েছে", "Proposal sent"));
        setRefreshKey((k) => k + 1);
      })
      .catch(() => {
        setSending(false);
        setProposalError(x("প্রস্তাব পাঠানো যায়নি", "Proposal could not be sent"));
      });
  };

  const submitReport = () => {
    if (!detail || reporting) return;
    setReporting(true);
    fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: detail.id,
        reason: REPORT_REASONS[reportReason] ?? "other",
        details: reportDetails.trim() || undefined,
      }),
    })
      .then((res) => {
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (!res.ok) throw new Error("report failed");
        setModal(null);
        setReportDetails("");
        setToast(x("রিপোর্ট জমা হয়েছে", "Report submitted"));
      })
      .catch(() =>
        setToast(x("রিপোর্ট জমা হয়নি। আবার চেষ্টা করুন।", "Report failed. Try again.")),
      )
      .finally(() => setReporting(false));
  };

  const actOnListing = (action: "sold" | "release" | "reactivate") => {
    if (!detail) return;
    setActing(true);
    fetch(`/api/listings/${detail.id}/${action}`, { method: "POST" })
      .then((res) => res.json().then((d) => ({ ok: res.ok, data: d as { error?: string } })))
      .then(({ ok, data }) => {
        setActing(false);
        if (!ok) {
          setToast(data.error ?? x("কাজটি হয়নি", "Action failed"));
          return;
        }
        setToast(
          action === "sold"
            ? x("বিক্রি সম্পন্ন", "Marked as sold")
            : action === "release"
              ? x("রিজার্ভ ছেড়ে দেওয়া হয়েছে", "Reservation released")
              : x("আবার সক্রিয় করা হয়েছে", "Reactivated"),
        );
        setRefreshKey((k) => k + 1);
      })
      .catch(() => {
        setActing(false);
        setToast(x("কাজটি হয়নি", "Action failed"));
      });
  };

  const actOnProposal = (proposalId: string, action: "accept" | "reject") => {
    setActing(true);
    fetch(`/api/proposals/${proposalId}/${action}`, { method: "POST" })
      .then((res) => res.json().then((d) => ({ ok: res.ok, data: d as { error?: string } })))
      .then(({ ok, data }) => {
        setActing(false);
        if (!ok) {
          setToast(data.error ?? x("কাজটি হয়নি", "Action failed"));
          return;
        }
        setToast(
          action === "accept"
            ? x("৭২ ঘণ্টার জন্য রিজার্ভ করা হয়েছে", "Reserved for 72 hours")
            : x("প্রস্তাব প্রত্যাখ্যান করা হয়েছে", "Proposal declined"),
        );
        setRefreshKey((k) => k + 1);
      })
      .catch(() => {
        setActing(false);
        setToast(x("কাজটি হয়নি", "Action failed"));
      });
  };

  if (loading) {
    return (
      <div className="container py-4 md:py-6">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="aspect-[4/3] rounded-lg bg-surface2 animate-pulse" />
          <div className="grid gap-3 content-start">
            <div className="h-8 bg-surface2 rounded w-4/5 animate-pulse" />
            <div className="h-4 bg-surface2 rounded w-1/3 animate-pulse" />
            <div className="h-10 bg-surface2 rounded w-1/2 animate-pulse" />
            <div className="h-40 bg-surface2 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !detail) {
    return (
      <div className="container mx-auto p-6 text-center grid gap-3 justify-items-center py-24">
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

  const d = detail;
  const status = d.status;
  const isOwn = d.isOwn;
  const canPropose = status === "active" && !isOwn && !d.myProposal;
  const left = hoursLeftUntil(d.reservedUntil);
  const signedIn = Boolean(session?.user?.id);

  const proposalRow = (p: ApiProposalMini) => (
    <div
      key={p.id}
      className="flex items-center gap-2 p-2 rounded-lg border border-line"
    >
      <Avatar n={p.buyerFirstName ?? p.buyerName ?? "?"} s={30} />
      <div className="flex-1 text-[14px] min-w-0">
        <b>{p.buyerFirstName ?? p.buyerName ?? x("ক্রেতা", "Buyer")}</b>
        {" · "}৳{lang === "bn" ? String(p.offerPrice).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯"[+c]) : p.offerPrice}
        <div className="text-[12px] text-muted truncate">
          {p.note} · {p.meetupPoint} · {p.preferredTime}
        </div>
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
            onClick={() => actOnProposal(p.id, "reject")}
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
    </div>
  );

  return (
    <div className="container py-4 md:py-6">
      <nav className="text-[13px] text-muted mb-3">
        <Link href="/listings" className="hover:text-accent">
          {x("বই", "Books")}
        </Link>
        <span> / {x(d.categoryBn, d.categoryEn)}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-8">
        <ListingGallery
          title={d.title}
          author={d.author}
          images={d.images}
          slide={slide}
          setSlide={setSlide}
          fav={fav}
          onToggleFav={() => setFav((v) => !v)}
          description={d.description}
        />

        <div className="grid gap-4 content-start">
          <div className="flex gap-3 items-start">
            <div className="flex-1 min-w-0">
              <h1 className="font-serif font-bold text-[26px] md:text-[30px] leading-tight">
                {d.title}
              </h1>
              <div className="text-muted">{d.author}</div>
            </div>
            <Status k={status === "assumed_sold" ? "expired" : status} />
          </div>

          <Price p={d.price} o={d.originalPrice ?? undefined} big />

          {status === "review" && (
            <Banner t="info" icon="Hourglass" title={x("পর্যালোচনায় আছে", "Under review")}>
              {x(
                "এই বিজ্ঞাপনটি এখনো অনুমোদিত হয়নি। অনুমোদনের পর সবার জন্য দেখা যাবে।",
                "This listing is not approved yet. It becomes public after approval.",
              )}
            </Banner>
          )}
          {status === "reserved" && (
            <Banner
              t="info"
              icon="Lock"
              title={
                isOwn
                  ? x("আপনি রিজার্ভ করেছেন", "You reserved this")
                  : d.isReservedBuyer
                    ? x("আপনার জন্য রিজার্ভ করা", "Reserved for you")
                    : x("অন্য কারো জন্য রিজার্ভ করা", "Reserved for someone else")
              }
            >
              {x(
                "৭২ ঘণ্টার মধ্যে বিক্রি না হলে আবার খুলে দেওয়া হতে পারে।",
                "May reopen if the deal does not complete within 72 hours.",
              )}
            </Banner>
          )}
          {status === "sold" && (
            <Banner t="info" icon="BadgeCheck">
              {x("বইটি বিক্রি হয়ে গেছে।", "This book has been sold.")}
            </Banner>
          )}
          {status === "assumed_sold" && (
            <Banner t="warn" icon="Clock" title={x("বিক্রি ধরা হয়েছে", "Assumed sold")}>
              {x(
                "৭২ ঘণ্টায় কোনো পদক্ষেপ নেওয়া হয়নি। ৭ দিনের মধ্যে আবার সক্রিয় করা যায়।",
                "No action in 72 hours. You can reactivate within 7 days.",
              )}
            </Banner>
          )}

          {status === "reserved" && d.reservedUntil && (
            <Countdown h={left.h} m={left.m} warn />
          )}

          <ListingSpecs
            categoryBn={d.categoryBn}
            categoryEn={d.categoryEn}
            edition={d.edition}
            condition={d.condition}
            areaBn={d.areaBn}
            areaEn={d.areaEn}
            createdAt={d.createdAt}
          />

          <SellerCard
            sellerId={d.seller.id}
            name={d.seller.name}
            firstName={d.seller.firstName}
            deals={d.seller.confirmedDeals}
            level={d.seller.verificationLevel}
          />

          {d.youtubeVideoId && (
            <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
              <h3 className="font-semibold">{x("ভিডিও", "Video")}</h3>
              <div className="aspect-video rounded-lg overflow-hidden">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${d.youtubeVideoId}`}
                  title={d.title}
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
            </div>
          )}

          <div className="lg:hidden bg-surface border border-line rounded-lg p-4">
            <h3 className="font-semibold mb-1">{x("বিবরণ", "Description")}</h3>
            <p className="text-[15px] text-muted">{d.description}</p>
          </div>

          {d.isReservedBuyer && d.sellerPhone && (
            <Banner t="ok" icon="Phone" title={x("বিক্রেতার যোগাযোগ", "Seller contact")}>
              {d.sellerPhone}
              <span className="block text-[12px] text-muted mt-1">
                {x(
                  "সামনা-সামনি দেখে নগদে লেনদেন করুন, অগ্রিম দেবেন না।",
                  "Meet in person and pay cash, never pay in advance.",
                )}
              </span>
            </Banner>
          )}

          {d.myProposal && (
            <Banner
              t="info"
              icon="Send"
              title={x("আপনার প্রস্তাব", "Your proposal")}
            >
              {x("প্রস্তাব", "Offer")}: ৳
              <P v={d.myProposal.offerPrice} />
              {" · "}
              {d.myProposal.status === "PENDING"
                ? x("অপেক্ষমাণ", "Pending")
                : d.myProposal.status === "RESERVED"
                  ? x("রিজার্ভড", "Reserved")
                  : d.myProposal.status === "ACCEPTED"
                    ? x("গৃহীত", "Accepted")
                    : d.myProposal.status === "DONE"
                      ? x("সম্পন্ন", "Done")
                      : d.myProposal.status === "DECLINED"
                        ? x("প্রত্যাখ্যাত", "Declined")
                        : x("ছেড়ে দেওয়া", "Released")}
              {" · "}
              {relativeTime(d.myProposal.createdAt, lang)}
            </Banner>
          )}

          {isOwn && d.proposals.length > 0 && (
            <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
              <h3 className="font-semibold">
                {x("প্রাপ্ত প্রস্তাব", "Received proposals")} ({d.proposals.length})
              </h3>
              {d.proposals.map(proposalRow)}
              <p className="text-[12px] text-muted">
                {x(
                  "একটি বইয়ে শুধু একজনকে রিজার্ভ করা যায়।",
                  "Only one buyer can be reserved per listing.",
                )}
              </p>
            </div>
          )}

          {isOwn && status === "reserved" && (
            <div className="flex gap-2">
              <Btn
                size="lg"
                icon="BadgeCheck"
                full
                st={acting ? "disabled" : "default"}
                onClick={() => actOnListing("sold")}
              >
                {x("বিক্রি সম্পন্ন", "Mark as sold")}
              </Btn>
              <Btn
                size="lg"
                v="secondary"
                st={acting ? "disabled" : "default"}
                onClick={() => actOnListing("release")}
              >
                {x("রিলিজ", "Release")}
              </Btn>
            </div>
          )}

          {isOwn && status === "assumed_sold" && (
            <Btn
              size="lg"
              icon="RotateCcw"
              full
              st={acting ? "disabled" : "default"}
              onClick={() => actOnListing("reactivate")}
            >
              {x("আবার সক্রিয় করুন", "Reactivate")}
            </Btn>
          )}

          {d.isReservedBuyer && status === "reserved" && (
            <Btn
              size="lg"
              icon="BadgeCheck"
              full
              st={acting ? "disabled" : "default"}
              onClick={() => actOnListing("sold")}
            >
              {x("বিক্রি সম্পন্ন", "Mark as sold")}
            </Btn>
          )}

          {!isOwn && (
            <div className="flex gap-2">
              <Btn
                size="lg"
                icon="Send"
                full
                st={!canPropose ? "disabled" : "default"}
                onClick={() => {
                  if (!signedIn) {
                    router.push("/login");
                    return;
                  }
                  if (canPropose) setModal("proposal");
                }}
              >
                {d.myProposal
                  ? x("প্রস্তাব পাঠানো হয়েছে", "Proposal sent")
                  : x("প্রস্তাব পাঠান", "Send proposal")}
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
          )}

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

      {d.similar.length > 0 && (
        <SimilarListings items={d.similar.map(cardToL)} />
      )}

      {modal === "proposal" && (
        <ProposalModal
          title={d.title}
          price={d.price}
          coverUrl={d.coverUrl}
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
          sending={sending}
          error={proposalError}
          onClose={() => setModal(null)}
          onSend={sendProposal}
        />
      )}

      {modal === "report" && (
        <ReportModal
          reportReason={reportReason}
          setReportReason={setReportReason}
          reportDetails={reportDetails}
          setReportDetails={setReportDetails}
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
