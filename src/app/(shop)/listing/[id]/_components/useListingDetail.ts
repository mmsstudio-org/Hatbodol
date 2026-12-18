"use client";

// HatBadal — listing detail state, queries and mutations.
// Split out of ListingDetail.tsx; behaviour unchanged.

import { toast } from "react-toastify";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import type { ApiListingDetail } from "@/lib/shop";
import { PROPOSAL_SEND_MESSAGES } from "@/lib/proposal-rules";
import { REPORT_REASONS } from "./ReportModal";
import { trackEvent } from "@/lib/analytics";
import { useFavoriteToggle } from "@/components/FavoriteHeart";
import { withPerformanceTrace } from "@/lib/performance";

export function useListingDetail(id: string) {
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

  // Shared ["listing", id] key with ModuleDetailClient, so the
  // detail fetch happens once for both.
  const {
    data: detail,
    isPending: loading,
    isError,
  } = useQuery({
    queryKey: ["listing", id],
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
    void queryClient.invalidateQueries({ queryKey: ["listing", id] });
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
    mutationFn: (action: "sold" | "release" | "reactivate" | "close") =>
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
        action === "close"
          ? x("লিস্টিং সরিয়ে ফেলা হয়েছে", "Listing closed")
          : action === "sold"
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

  const actOnListing = (action: "sold" | "release" | "reactivate" | "close") => {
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
      toast.success(x("লিস্টিং আবার Active হয়েছে", "Listing is Active again"));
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


  return {
    x, lang, session, router, queryClient, slide, setSlide, modal, setModal,
    offer, setOffer, note, setNote, contact, setContact, proposalError,
    acceptTarget, setAcceptTarget, declineTarget, setDeclineTarget,
    reportReason, setReportReason, reportDetails, setReportDetails,
    revertOpen, setRevertOpen, now, detail, loading, fav, toggleFav,
    notFound, invalidateDetail, sending, sendProposal, submitReport,
    acting, actOnListing, actOnProposal, unblockMutation, revertMutation,
    actOnProposalMutation, unlockMs, buyerSoldLocked,
  };
}

export type ListingDetailState = ReturnType<typeof useListingDetail>;
