// HatBadal — listing detail, wired to the real database.
// States: Active / Reserved / Sold / own listing / under review.
// Buyers send proposals; the seller sees received proposals and can
// accept (reserves exactly one buyer for 72h) or decline. An accepted
// proposal reveals the seller's contact to that buyer only. The public
// view never shows a name, address or phone.

"use client";

import { toast } from "react-toastify";
import { useState } from "react";
import Link from "next/link";
import {
  Banner,
  Btn,
  Countdown,
  Icon,
  Money,
  P,
  Price,
  Status,
  SkeletonDetail,
} from "@/components/ui";
import {
  cardToL,
  hoursLeftUntil,
  relativeTime,
} from "@/lib/shop";
import ListingGallery from "./ListingGallery";
import ListingSpecs from "./ListingSpecs";
import SellerCard from "./SellerCard";
import ContactCard from "@/components/proposals/ContactCard";
import { MAX_PROPOSALS_PER_LISTING } from "@/lib/proposal-rules";
import SimilarListings from "./SimilarListings";
import { SoldRevertExpiredNote } from "@/components/listings/RevertSoldModal";
import { formatSoldWait } from "@/lib/sold-mark";
import { trackEvent } from "@/lib/analytics";
import { locationPair } from "@/lib/location-display";
import { useListingDetail } from "./useListingDetail";
import ProposalRow from "./ProposalRow";
import ListingDetailModals from "./ListingDetailModals";
import CloseListingModal from "@/components/listings/CloseListingModal";

export default function ListingDetail({ id }: { id: string }) {
  const state = useListingDetail(id);
  const [closeOpen, setCloseOpen] = useState(false);
  const {
    x, lang, session, router, slide, setSlide, setModal,
    setRevertOpen, now, detail, loading, fav, toggleFav, notFound, acting,
    actOnListing, actOnProposal, unblockMutation, revertMutation,
    unlockMs, buyerSoldLocked, setDeclineTarget,
  } = state;

  if (loading) {
    return (
      <div className="container py-4 md:py-6">
        <SkeletonDetail label={x("লিস্টিং লোড হচ্ছে", "Loading listing")} />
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
            "লিস্টিংটি পাওয়া যায়নি, বা সরিয়ে নেওয়া হয়েছে।",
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
  const myActiveProposal =
    d.myProposal &&
    ["PENDING", "ACCEPTED", "RESERVED"].includes(d.myProposal.status);
  const canPropose =
    status === "active" &&
    !isOwn &&
    !d.myBlocked &&
    !myActiveProposal &&
    d.myProposalCount < MAX_PROPOSALS_PER_LISTING;
  const showAdminBar =
    !isOwn &&
    ((d.canReview && status === "review") ||
      (d.canManageListings && status !== "review"));
  const left = hoursLeftUntil(d.reservedUntil);
  const signedIn = Boolean(session?.user?.id);


  return (
    <div
      className="container py-4 md:py-6"
    >
      <nav className="text-[13px] text-muted mb-3">
        <Link href="/listings" className="hover:text-accent">
          {x("বই", "Books")}
        </Link>
        <span> / {x(d.categoryBn, d.categoryEn)}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:items-start">
        <ListingGallery
          title={d.title}
          author={d.author}
          module={d.module}
          images={d.images}
          slide={slide}
          setSlide={setSlide}
          fav={fav}
          onToggleFav={() => void toggleFav()}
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
            <Banner
              t="warn"
              icon="Hourglass"
              title={x("পর্যালোচনা অপেক্ষমাণ", "Pending review")}
            >
              {x(
                "এই লিস্টিংটি এখনো public নয়। শুধু বিক্রেতা ও অনুমোদিত admin এটি দেখতে পারবেন। অনুমোদনের পর সবার জন্য দেখা যাবে।",
                "This listing is not public yet. Only the seller and authorized admins can view it. It becomes public after approval.",
              )}
            </Banner>
          )}
          {status === "rejected" && isOwn && (
            <Banner
              t="bad"
              icon="CircleAlert"
              title={x("লিস্টিংটি অনুমোদিত হয়নি", "Listing was not approved")}
            >
              <span className="grid gap-2 justify-items-start">
                <span>
                  {d.reviewNote
                    ? x(`কারণ: ${d.reviewNote}`, `Reason: ${d.reviewNote}`)
                    : x(
                        "কারণ জানানো হয়নি। তথ্য ঠিক করে আবার পাঠাতে পারেন।",
                        "No reason was given. You can fix the details and resubmit.",
                      )}
                </span>
                <Link
                  href={`/my-listings/${d.id}/resubmit`}
                  className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
                >
                  {x("ঠিক করে আবার পাঠান", "Fix and resubmit")}
                </Link>
              </span>
            </Banner>
          )}
          {((status === "rejected" && !isOwn) ||
            status === "hidden" ||
            status === "expired") && (
            <Banner
              t="warn"
              icon="EyeOff"
              title={x("Public নয়", "Not public")}
            >
              {x(
                "এই লিস্টিংটি public নয়। শুধু বিক্রেতা ও অনুমোদিত admin এটি দেখতে পারবেন।",
                "This listing is not public. Only the seller and authorized admins can view it.",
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
            location={locationPair(
              {
                areaBn: d.areaBn,
                areaEn: d.areaEn,
                upazilaBn: d.upazilaBn ?? null,
                upazilaEn: d.upazilaEn ?? null,
                districtBn: d.districtBn ?? null,
                districtEn: d.districtEn ?? null,
              },
              true,
            )}
            createdAt={d.createdAt}
          />

          <SellerCard
            sellerId={d.seller.id}
            name={d.seller.name}
            firstName={d.seller.firstName}
            image={d.seller.image}
            deals={d.seller.confirmedDeals}
            phoneVerified={d.seller.phoneVerified}
            trusted={d.seller.trusted}
          />

          {d.youtubeVideoId && (
            <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
              <h3 className="font-semibold">{x("ভিডিও", "Video")}</h3>
              <div className="relative aspect-video rounded-lg overflow-hidden bg-surface2">
                <div
                  className="absolute inset-0 grid place-items-center text-muted"
                  aria-hidden
                >
                  <span className="grid justify-items-center gap-2">
                    <span className="w-12 h-12 rounded-full bg-black/70 text-white grid place-items-center">
                      <Icon n="Play" s={20} />
                    </span>
                    <span className="text-[13px]">
                      {x("ভিডিও লোড হচ্ছে…", "Loading video…")}
                    </span>
                  </span>
                </div>
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${d.youtubeVideoId}`}
                  title={d.title}
                  allowFullScreen
                  loading="lazy"
                  className="relative w-full h-full"
                />
              </div>
            </div>
          )}

          <div className="lg:hidden bg-surface border border-line rounded-lg p-4">
            <h3 className="font-semibold mb-1">{x("বিবরণ", "Description")}</h3>
            <p className="text-[15px] text-muted whitespace-pre-line break-words">
              {d.description.trim()
                ? d.description
                : x("বিবরণ দেওয়া হয়নি।", "No description was provided.")}
            </p>
          </div>

          {d.isReservedBuyer && d.myProposal && (
            <ContactCard
              userId={d.seller.id}
              name={d.seller.firstName ?? d.seller.name ?? x("বিক্রেতা", "Seller")}
              image={d.seller.image}
              phone={d.sellerPhone}
              note={d.myProposal.sellerNote}
              meetupPoint={d.myProposal.meetupPoint}
              preferredTime={d.myProposal.preferredTime}
              roleLabel={x("বিক্রেতার যোগাযোগ", "Seller contact")}
              phoneHiddenReason={
                d.myProposal.sellerShareContact ? "no_phone" : "not_shared"
              }
            />
          )}
          {d.isAdminViewer && !d.isReservedBuyer && d.sellerPhone && (
            <Banner
              t="ok"
              icon="Phone"
              title={x("Admin: বিক্রেতার যোগাযোগ", "Admin: Seller contact")}
            >
              {d.sellerPhone}
            </Banner>
          )}
          {isOwn &&
            status === "reserved" &&
            (() => {
              const reserved = d.proposals.find(
                (p) => p.id === d.reservedProposalId,
              );
              return reserved ? (
                <ContactCard
                  userId={reserved.buyerId}
                  name={
                    reserved.buyerFirstName ??
                    reserved.buyerName ??
                    x("ক্রেতা", "Buyer")
                  }
                  image={reserved.buyerImage}
                  phone={reserved.contact ?? reserved.buyerPhone}
                  note={reserved.note}
                  meetupPoint={reserved.meetupPoint}
                  preferredTime={reserved.preferredTime}
                  roleLabel={x("ক্রেতার যোগাযোগ", "Buyer contact")}
                  phoneHiddenReason="no_phone"
                />
              ) : null;
            })()}

          {d.myProposal && (
            <Banner
              t="info"
              icon="Send"
              title={x("আপনার প্রস্তাব", "Your proposal")}
            >
              {x("প্রস্তাব", "Offer")}: <Money v={d.myProposal.offerPrice} />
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
              {d.myProposal.status === "DECLINED" &&
                d.myProposal.declineReason && (
                  <span className="block mt-1">
                    {x("কারণ", "Reason")}: {d.myProposal.declineReason}
                  </span>
                )}
              {d.myBlocked && (
                <span className="block mt-1">
                  {x(
                    "এই লিস্টিংয়ে আপনি আর প্রস্তাব পাঠাতে পারবেন না।",
                    "You cannot send another proposal on this listing.",
                  )}
                </span>
              )}
              {!d.myBlocked &&
                d.myProposalCount >= MAX_PROPOSALS_PER_LISTING && (
                  <span className="block mt-1">
                    {x(
                      "এই লিস্টিংয়ে প্রস্তাব পাঠানোর সীমা শেষ হয়েছে।",
                      "You have reached the proposal limit for this listing.",
                    )}
                  </span>
                )}
            </Banner>
          )}

          {isOwn && d.proposals.length > 0 && (
            <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
              <h3 className="font-semibold">
                {x("প্রাপ্ত প্রস্তাব", "Received proposals")} (<P v={d.proposals.length} />)
              </h3>
              {d.proposals.map((p) => (
                <ProposalRow
                  key={p.id}
                  p={p}
                  x={x}
                  status={status}
                  acting={acting}
                  actOnProposal={actOnProposal}
                  setDeclineTarget={setDeclineTarget}
                  unblockMutation={unblockMutation}
                />
              ))}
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

          {isOwn && status === "active" && (
            <Btn
              size="lg"
              v="secondary"
              full
              st={acting ? "disabled" : "default"}
              onClick={() => setCloseOpen(true)}
            >
              {x("সরিয়ে ফেলুন", "Close listing")}
            </Btn>
          )}

          {isOwn && status === "hidden" && (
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
            <div className="grid gap-1.5">
              <Btn
                size="lg"
                icon="BadgeCheck"
                full
                st={acting || buyerSoldLocked ? "disabled" : "default"}
                onClick={() => !buyerSoldLocked && actOnListing("sold")}
              >
                {x("বিক্রি সম্পন্ন", "Mark as sold")}
              </Btn>
              {buyerSoldLocked && unlockMs !== null && (
                <p className="text-[13px] text-muted text-center">
                  {x(
                    `আরও ${formatSoldWait(unlockMs - now, "bn")} পরে বিক্রি সম্পন্ন করতে পারবেন`,
                    `You can mark this sold in ${formatSoldWait(unlockMs - now, "en")}`,
                  )}
                </p>
              )}
            </div>
          )}

          {isOwn && status === "sold" && (
            <div className="grid gap-1.5">
              {d.soldMarkedBy === "buyer" && (
                <p className="text-[13px] text-muted">
                  {x(
                    "ক্রেতা বিক্রি সম্পন্ন চিহ্নিত করেছেন। লেনদেন না হয়ে থাকলে বিক্রি ফিরিয়ে Active করতে পারেন।",
                    "The buyer marked this sold. If no deal happened, you can revert it to Active.",
                  )}
                </p>
              )}
              <Btn
                size="lg"
                v="secondary"
                icon="RotateCcw"
                full
                st={
                  revertMutation.isPending || d.soldRevertExpired
                    ? "disabled"
                    : "default"
                }
                onClick={() => setRevertOpen(true)}
              >
                {x("বিক্রি ফিরিয়ে Active করুন", "Revert sale to Active")}
              </Btn>
              {d.soldRevertExpired && <SoldRevertExpiredNote />}
            </div>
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
                {canPropose && d.myProposal
                  ? x("আবার প্রস্তাব পাঠান", "Send proposal again")
                  : d.myProposal
                    ? x("প্রস্তাব পাঠানো হয়েছে", "Proposal sent")
                    : x("প্রস্তাব পাঠান", "Send proposal")}
              </Btn>
              <Btn
                size="lg"
                v="secondary"
                icon="Share2"
                onClick={() => {
                  trackEvent("share", {
                    method: "copy_link",
                    content_type: "listing",
                    item_id: d.id,
                    module: d.module?.toLowerCase() ?? "books",
                    category: d.categoryKey,
                    area_slug: d.areaSlug,
                  });
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.href).catch(() => {});
                  }
                  toast.success(x("লিংক কপি হয়েছে", "Link copied"));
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
            {x("এই লিস্টিং রিপোর্ট করুন", "Report this listing")}
          </button>
        </div>
      </div>

      {d.similar.length > 0 && (
        <SimilarListings items={d.similar.map(cardToL)} />
      )}

      {closeOpen && (
        <CloseListingModal
          title={d.title}
          pendingCount={
            d.proposals.filter((pr) => pr.status === "PENDING").length
          }
          acting={acting}
          onClose={() => setCloseOpen(false)}
          onConfirm={() => {
            setCloseOpen(false);
            actOnListing("close");
          }}
        />
      )}
      <ListingDetailModals
        state={state}
        d={d}
        status={status}
        showAdminBar={showAdminBar}
        id={id}
      />
    </div>
  );
}
