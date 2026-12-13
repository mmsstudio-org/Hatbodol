// HatBodol — listing detail, wired to the real database.
// States: Active / Reserved / Sold / own listing / under review.
// Buyers send proposals; the seller sees received proposals and can
// accept (reserves exactly one buyer for 72h) or decline. An accepted
// proposal reveals the seller's contact to that buyer only. The public
// view never shows a name, address or phone.

"use client";

import { toast } from "react-toastify";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import {
  Avatar,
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
  type ApiListingDetail,
  type ApiProposalMini,
} from "@/lib/shop";
import ListingGallery from "./ListingGallery";
import ListingSpecs from "./ListingSpecs";
import SellerCard from "./SellerCard";
import ProposalModal from "./ProposalModal";
import DeclineProposalModal from "@/components/proposals/DeclineProposalModal";
import AcceptProposalModal from "@/components/proposals/AcceptProposalModal";
import ContactCard from "@/components/proposals/ContactCard";
import {
  MAX_PROPOSALS_PER_LISTING,
  PROPOSAL_SEND_MESSAGES,
} from "@/lib/proposal-rules";
import ReportModal, { REPORT_REASONS } from "./ReportModal";
import SimilarListings from "./SimilarListings";
import AdminReviewBar from "./AdminReviewBar";
import RevertSoldModal, {
  SoldRevertExpiredNote,
} from "@/components/listings/RevertSoldModal";
import { formatSoldWait } from "@/lib/sold-mark";
import { trackEvent } from "@/lib/analytics";
import { useFavoriteToggle } from "@/components/FavoriteHeart";
import { withPerformanceTrace } from "@/lib/performance";

export default function ListingDetail({ id }: { id: string }) {
  const x = useT2();
  const lang = useLang();
  const { data: session } = useSession();
  const router = useRouter();

  const queryClient = useQueryClient();
  const [slide, setSlide] = useState(0);
  const [modal, setModal] = useState<null | "proposal" | "report">(null);
  const [offer, setOffer] = useState("");
  const [note, setNote] = useState("");
  const [contact, setContact] = useState("");
  const [proposalError, setProposalError] = useState<string | null>(null);
  const [acceptTarget, setAcceptTarget] = useState<{
    proposalId: string;
    buyerName: string;
    buyerImage: string | null;
  } | null>(null);
  const [declineTarget, setDeclineTarget] = useState<{
    proposalId: string;
    buyerName: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState(0);
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);
  const [revertOpen, setRevertOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Shared ["listings", id] key with ModuleDetailClient, so the
  // detail fetch happens once for both.
  const {
    data: detail,
    isPending: loading,
    isError,
  } = useQuery({
    queryKey: ["listings", id],
    queryFn: () =>
      apiGet<{ listing: ApiListingDetail }>(
        `/api/listings/${encodeURIComponent(id)}`,
      ).then((d) => d.listing),
  });
  const { fav, toggle: toggleFav } = useFavoriteToggle(
    detail?.id ?? id,
    detail?.isFavorite ?? false,
    {
      module: detail?.module?.toLowerCase(),
      categoryKey: detail?.categoryKey,
      areaSlug: detail?.areaSlug,
      price: detail?.price,
    },
  );
  // Any load failure shows the same "not found" page as before.
  const notFound = isError || detail === null;
  const viewedItemRef = useRef("");
  useEffect(() => {
    if (!detail || viewedItemRef.current === detail.id) return;
    viewedItemRef.current = detail.id;
    trackEvent("view_item", {
      item_id: detail.id,
      module: detail.module?.toLowerCase() ?? "books",
      category: detail.categoryKey,
      area_slug: detail.areaSlug,
      price: detail.price,
      value: detail.price,
      currency: "BDT",
      status: detail.status,
      proposal_count: detail.proposalCount,
      has_photo: detail.images.length > 0,
      has_video: Boolean(detail.youtubeVideoId),
    });
  }, [detail]);

  const invalidateDetail = () => {
    void queryClient.invalidateQueries({ queryKey: ["listings"] });
  };

  const sendProposalMutation = useMutation({
    mutationFn: (body: {
      listingId: string;
      offerPrice: number;
      meetupPoint: string;
      preferredTime: string;
      preferredTimeAt: string;
      preferredTimeLang: string;
      note: string;
      contact?: string;
      riskUnderstood: boolean;
    }) =>
      withPerformanceTrace("proposal_submit", () =>
        apiSend("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      ),
    onSuccess: (_data, variables) => {
      if (detail) {
        trackEvent("proposal_sent", {
          item_id: detail.id,
          module: detail.module?.toLowerCase() ?? "books",
          category: detail.categoryKey,
          area_slug: detail.areaSlug,
          offer_price: variables.offerPrice,
          asking_price: detail.price,
          value: variables.offerPrice,
          currency: "BDT",
        });
      }
      setModal(null);
      toast.success(x("প্রস্তাব পাঠানো হয়েছে", "Proposal sent"));
      invalidateDetail();
    },
    onError: (e) => {
      const known = Object.values(PROPOSAL_SEND_MESSAGES).find(
        (m) => m[1] === e.message,
      );
      setProposalError(
        known
          ? x(known[0], known[1])
          : e.message ||
              x("প্রস্তাব পাঠানো যায়নি", "Proposal could not be sent"),
      );
    },
  });
  const sending = sendProposalMutation.isPending;

  const sendProposal = (
    meetupLabel: string,
    timeLabel: string,
    preferredTimeAt: string,
    risk: boolean,
  ) => {
    if (!detail) return;
    setProposalError(null);
    sendProposalMutation.mutate({
      listingId: detail.id,
      offerPrice: Number(offer) || 0,
      meetupPoint: meetupLabel,
      preferredTime: timeLabel,
      preferredTimeAt,
      preferredTimeLang: lang,
      note,
      contact: contact.trim() || undefined,
      riskUnderstood: risk,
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
        toast.success(x("রিপোর্ট জমা হয়েছে", "Report submitted"));
      })
      .catch(() =>
        toast.error(x("রিপোর্ট জমা হয়নি। আবার চেষ্টা করুন।", "Report failed. Try again.")),
      )
      .finally(() => setReporting(false));
  };

  const actOnListingMutation = useMutation({
    mutationFn: (action: "sold" | "release" | "reactivate") =>
      apiSend(`/api/listings/${detail?.id}/${action}`, { method: "POST" }),
    onSuccess: (_d, action) => {
      if (detail && action === "sold") {
        const agreed =
          detail.proposals.find((p) => p.id === detail.reservedProposalId)
            ?.offerPrice ??
          detail.myProposal?.offerPrice ??
          detail.price;
        trackEvent("sale_completed", {
          item_id: detail.id,
          module: detail.module?.toLowerCase() ?? "books",
          category: detail.categoryKey,
          area_slug: detail.areaSlug,
          asking_price: detail.price,
          value: agreed,
          currency: "BDT",
          actor_role: detail.isOwn ? "seller" : "buyer",
        });
      }
      if (detail && action === "release") {
        trackEvent("proposal_released", {
          item_id: detail.id,
          module: detail.module?.toLowerCase() ?? "books",
          category: detail.categoryKey,
          area_slug: detail.areaSlug,
        });
      }
      toast.success(
        action === "sold"
          ? x("বিক্রি সম্পন্ন", "Marked as sold")
          : action === "release"
            ? x("রিজার্ভ ছেড়ে দেওয়া হয়েছে", "Reservation released")
            : x("আবার সক্রিয় করা হয়েছে", "Reactivated"),
      );
      invalidateDetail();
    },
    onError: (e) => {
      toast.error(e.message || x("কাজটি হয়নি", "Action failed"));
    },
  });

  const actOnProposalMutation = useMutation({
    mutationFn: ({
      proposalId,
      action,
      reason,
      block,
      sellerNote,
      sellerShareContact,
    }: {
      proposalId: string;
      action: "accept" | "reject";
      reason?: string;
      block?: boolean;
      sellerNote?: string;
      sellerShareContact?: boolean;
    }) =>
      apiSend(`/api/proposals/${proposalId}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "reject"
            ? { reason: reason ?? "", block: Boolean(block) }
            : {
                sellerNote: sellerNote ?? "",
                sellerShareContact: sellerShareContact !== false,
              },
        ),
      }),
    onSuccess: (_d, { proposalId, action, block }) => {
      if (detail) {
        const proposal = detail.proposals.find((p) => p.id === proposalId);
        const params = {
          item_id: detail.id,
          module: detail.module?.toLowerCase() ?? "books",
          category: detail.categoryKey,
          area_slug: detail.areaSlug,
          offer_price: proposal?.offerPrice ?? detail.price,
          asking_price: detail.price,
          value: proposal?.offerPrice ?? detail.price,
          currency: "BDT",
        };
        if (action === "accept") {
          trackEvent("proposal_accepted", params);
          trackEvent("proposal_reserved", params);
        } else {
          trackEvent("proposal_declined", {
            ...params,
            blocked_buyer: Boolean(block),
          });
        }
      }
      toast.success(
        action === "accept"
          ? x("৭২ ঘণ্টার জন্য রিজার্ভ করা হয়েছে", "Reserved for 72 hours")
          : x("প্রস্তাব প্রত্যাখ্যান করা হয়েছে", "Proposal declined"),
      );
      setDeclineTarget(null);
      setAcceptTarget(null);
      invalidateDetail();
    },
    onError: (e) => {
      toast.error(e.message || x("কাজটি হয়নি", "Action failed"));
    },
  });
  const acting =
    actOnListingMutation.isPending || actOnProposalMutation.isPending;

  const actOnListing = (action: "sold" | "release" | "reactivate") => {
    if (!detail) return;
    actOnListingMutation.mutate(action);
  };

  const actOnProposal = (proposalId: string, action: "accept" | "reject") => {
    if (action === "accept") {
      const proposal = detail?.proposals.find((p) => p.id === proposalId);
      setAcceptTarget({
        proposalId,
        buyerName:
          proposal?.buyerFirstName ??
          proposal?.buyerName ??
          x("ক্রেতা", "Buyer"),
        buyerImage: proposal?.buyerImage ?? null,
      });
      return;
    }
    actOnProposalMutation.mutate({ proposalId, action });
  };

  const unblockMutation = useMutation({
    mutationFn: (buyerId: string) =>
      apiSend(`/api/listings/${detail?.id}/unblock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buyerId }),
      }),
    onSuccess: () => {
      toast.success(x("ব্লক তুলে নেওয়া হয়েছে", "Buyer unblocked"));
      invalidateDetail();
    },
    onError: (e) => {
      toast.error(e.message || x("কাজটি হয়নি", "Action failed"));
    },
  });

  const revertMutation = useMutation({
    mutationFn: ({ reason, blockBuyer }: { reason: string; blockBuyer: boolean }) =>
      apiSend(`/api/listings/${detail?.id}/revert-sold`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, blockBuyer }),
      }),
    onSuccess: () => {
      toast.success(x("বিজ্ঞাপন আবার Active হয়েছে", "Listing is Active again"));
      setRevertOpen(false);
      invalidateDetail();
    },
    onError: (e) => {
      toast.error(e.message || x("কাজটি হয়নি", "Action failed"));
    },
  });

  // Buyer sold-mark lock countdown: tick so the button unlocks
  // by itself when the admin-set delay passes.
  const unlockMs = detail?.buyerSoldUnlockAt
    ? new Date(detail.buyerSoldUnlockAt).getTime()
    : null;
  const buyerSoldLocked =
    Boolean(detail?.isReservedBuyer) &&
    !detail?.isOwn &&
    unlockMs !== null &&
    now < unlockMs;
  useEffect(() => {
    if (!buyerSoldLocked) return;
    const t = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, [buyerSoldLocked]);

  if (loading) {
    return (
      <div className="container py-4 md:py-6">
        <SkeletonDetail label={x("বিজ্ঞাপন লোড হচ্ছে", "Loading listing")} />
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

  const proposalRow = (p: ApiProposalMini) => (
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
            {x("এই বিজ্ঞাপনে ব্লক করা", "Blocked on this listing")}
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
                "এই বিজ্ঞাপনটি এখনো public নয়। শুধু বিক্রেতা ও অনুমোদিত admin এটি দেখতে পারবেন। অনুমোদনের পর সবার জন্য দেখা যাবে।",
                "This listing is not public yet. Only the seller and authorized admins can view it. It becomes public after approval.",
              )}
            </Banner>
          )}
          {status === "rejected" && isOwn && (
            <Banner
              t="bad"
              icon="CircleAlert"
              title={x("বিজ্ঞাপনটি অনুমোদিত হয়নি", "Listing was not approved")}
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
                "এই বিজ্ঞাপনটি public নয়। শুধু বিক্রেতা ও অনুমোদিত admin এটি দেখতে পারবেন।",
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
            areaBn={d.areaBn}
            areaEn={d.areaEn}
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
                    "এই বিজ্ঞাপনে আপনি আর প্রস্তাব পাঠাতে পারবেন না।",
                    "You cannot send another proposal on this listing.",
                  )}
                </span>
              )}
              {!d.myBlocked &&
                d.myProposalCount >= MAX_PROPOSALS_PER_LISTING && (
                  <span className="block mt-1">
                    {x(
                      "এই বিজ্ঞাপনে প্রস্তাব পাঠানোর সীমা শেষ হয়েছে।",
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
          module={d.module}
          price={d.price}
          coverUrl={d.coverUrl}
          offer={offer}
          setOffer={setOffer}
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

      {showAdminBar && (
        <AdminReviewBar
          listingId={d.id}
          title={d.title}
          status={status}
          canReview={d.canReview}
          canManage={d.canManageListings}
          soldMarkedByBuyer={d.soldMarkedBy === "buyer"}
          soldRevertExpired={d.soldRevertExpired}
          onStatusChange={(nextStatus) => {
            if (nextStatus !== "deleted") {
              queryClient.setQueryData<ApiListingDetail>(
                ["listings", id],
                (old) => (old ? { ...old, status: nextStatus } : old),
              );
              invalidateDetail();
            }
            void queryClient.invalidateQueries({
              queryKey: ["admin", "review"],
            });
            void queryClient.invalidateQueries({
              queryKey: ["admin", "listings"],
            });
            void queryClient.invalidateQueries({
              queryKey: ["admin", "reports"],
            });
          }}
        />
      )}

      {revertOpen && (
        <RevertSoldModal
          title={d.title}
          buyerMarkedSold={d.soldMarkedBy === "buyer"}
          acting={revertMutation.isPending}
          onClose={() => setRevertOpen(false)}
          onConfirm={(reason, blockBuyer) =>
            revertMutation.mutate({ reason, blockBuyer })
          }
        />
      )}

      {acceptTarget && (
        <AcceptProposalModal
          buyerName={acceptTarget.buyerName}
          buyerImage={acceptTarget.buyerImage}
          acting={acting}
          onClose={() => setAcceptTarget(null)}
          onConfirm={(sellerNote, sellerShareContact) =>
            actOnProposalMutation.mutate({
              proposalId: acceptTarget.proposalId,
              action: "accept",
              sellerNote,
              sellerShareContact,
            })
          }
        />
      )}

      {declineTarget && (
        <DeclineProposalModal
          buyerName={declineTarget.buyerName}
          acting={acting}
          onClose={() => setDeclineTarget(null)}
          onConfirm={(reason, block) =>
            actOnProposalMutation.mutate({
              proposalId: declineTarget.proposalId,
              action: "reject",
              reason,
              block,
            })
          }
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

      
    </div>
  );
}
