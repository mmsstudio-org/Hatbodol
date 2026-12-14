"use client";

// HatBodol — listing detail modals and admin review bar
// (proposal, report, revert-sold, accept/decline).
// Split out of ListingDetail.tsx; behaviour unchanged.

import type { ApiListingDetail } from "@/lib/shop";
import ProposalModal from "./ProposalModal";
import DeclineProposalModal from "@/components/proposals/DeclineProposalModal";
import AcceptProposalModal from "@/components/proposals/AcceptProposalModal";
import ReportModal from "./ReportModal";
import AdminReviewBar from "./AdminReviewBar";
import RevertSoldModal from "@/components/listings/RevertSoldModal";
import type { ListingDetailState } from "./useListingDetail";

export interface ListingDetailModalsProps {
  state: ListingDetailState;
  d: ApiListingDetail;
  status: string;
  showAdminBar: boolean;
  id: string;
}

export default function ListingDetailModals({
  state,
  d,
  status,
  showAdminBar,
  id,
}: ListingDetailModalsProps) {
  const {
    modal, setModal, offer, setOffer, note, setNote, contact, setContact,
    proposalError, sending, sendProposal, acceptTarget, setAcceptTarget,
    declineTarget, setDeclineTarget, reportReason, setReportReason,
    reportDetails, setReportDetails, submitReport, revertOpen,
    setRevertOpen, revertMutation, acting, actOnProposalMutation,
    queryClient, invalidateDetail,
  } = state;
  return (
    <>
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
    </>
  );
}
