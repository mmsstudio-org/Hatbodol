// HatBodol — admin listings revert, delete and reject modals.

"use client";

import { Btn, Modal } from "@/components/ui";
import RevertSoldModal from "@/components/listings/RevertSoldModal";
import type { useAdminListings } from "./useAdminListings";

export default function ListingsModals({
  a,
}: {
  a: ReturnType<typeof useAdminListings>;
}) {
  const {
    x, busyId, confirmDelete, setConfirmDelete, rejectRow,
    setRejectRow, rejectReason, setRejectReason, revertRow,
    setRevertRow, totpRetry, act, revertSold,
  } = a;
  return (
    <>
{revertRow && (
  <RevertSoldModal
    title={revertRow.title}
    buyerMarkedSold={Boolean(revertRow.soldMarkedByBuyer)}
    acting={busyId === revertRow.id}
    onClose={() => setRevertRow(null)}
    onConfirm={(reason, blockBuyer) =>
      revertSold(revertRow, reason, blockBuyer)
    }
  />
)}

{confirmDelete && !totpRetry && (
  <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
    <button
      type="button"
      aria-label={x("বন্ধ", "Close")}
      onClick={() => setConfirmDelete(null)}
      className="absolute inset-0 bg-black/50"
    />
    <div className="relative w-full max-w-md">
      <Modal
        onClose={() => setConfirmDelete(null)}
        closeLabel={x("বন্ধ", "Close")}
        title={x("লিস্টিং মুছে ফেলবেন?", "Delete this listing?")}
        foot={
          <>
            <Btn v="ghost" onClick={() => setConfirmDelete(null)}>
              {x("ক্যানসেল", "Cancel")}
            </Btn>
            <Btn
              v="danger"
              onClick={() => {
                act(confirmDelete, "delete");
                setConfirmDelete(null);
              }}
            >
              {x("মুছে ফেলুন", "Delete")}
            </Btn>
          </>
        }
      >
        <p className="text-[14px] leading-relaxed">
          {confirmDelete.title}
          <br />
          {x("মোছা লিস্টিং আর ফেরত আসবে না।", "A deleted listing cannot be restored.")}
        </p>
      </Modal>
    </div>
  </div>
)}

{rejectRow && !totpRetry && (
  <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
    <button
      type="button"
      aria-label={x("বন্ধ", "Close")}
      onClick={() => setRejectRow(null)}
      className="absolute inset-0 bg-black/50"
    />
    <div className="relative w-full max-w-md">
      <Modal
        onClose={() => setRejectRow(null)}
        closeLabel={x("বন্ধ", "Close")}
        title={x("প্রত্যাখ্যানের কারণ", "Reason for rejection")}
        foot={
          <>
            <Btn v="ghost" onClick={() => setRejectRow(null)}>
              {x("ক্যানসেল", "Cancel")}
            </Btn>
            <Btn
              v="danger"
              onClick={() => {
                act(rejectRow, "reject", rejectReason);
                setRejectRow(null);
              }}
            >
              {x("প্রত্যাখ্যান করুন", "Reject")}
            </Btn>
          </>
        }
      >
        <textarea
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder={x("বিক্রেতাকে কী জানাবেন লিখুন", "Write what to tell the seller")}
          rows={3}
          className="w-full px-3 py-2 rounded-lg bg-surface border border-line outline-none text-[14px] focus:border-accent"
        />
      </Modal>
    </div>
  </div>
)}
    </>
  );
}
