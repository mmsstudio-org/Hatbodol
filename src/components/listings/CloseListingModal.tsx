// HatBadal — confirm closing an active listing (e.g. sold outside
// HatBadal). Pending proposals are declined, buyers notified, and
// no sold/deal count is added.

"use client";

import { useModalA11y } from "@/components/ui/use-modal-a11y";
import { useOverlayExit } from "@/components/ui/use-overlay";
import { Btn, Icon } from "@/components/ui";
import { useT2 } from "@/lib/i18n";

export default function CloseListingModal({
  title,
  pendingCount,
  acting,
  onClose,
  onConfirm,
}: {
  title: string;
  pendingCount: number;
  acting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { closing, requestClose } = useOverlayExit(onClose);
  const { ref, onKeyDown } = useModalA11y(requestClose);
  const x = useT2();
  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      onKeyDown={onKeyDown}
      className={`overlay-enter fixed inset-0 z-50 flex items-end md:items-center justify-center ${closing ? "opacity-0 transition-opacity duration-200" : ""}`}
    >
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={() => requestClose()}
        className="absolute inset-0 bg-black/50"
      />
      <div className={`relative w-full md:w-[28rem] max-h-[88vh] overflow-y-auto bg-surface border border-line rounded-t-2xl md:rounded-xl shadow-xl mx-auto ${closing ? "bottom-panel-exit" : "bottom-panel-enter"}`}>
        <div className="w-10 h-1 rounded-full bg-line mx-auto mt-2 md:hidden" />
        <div className="flex items-center justify-between px-5 h-14 border-b border-line">
          <h3 className="font-serif font-bold text-[17px]">
            {x("লিস্টিং সরিয়ে ফেলুন", "Close listing")}
          </h3>
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => requestClose()}
            className="cursor-pointer text-muted min-h-[44px] min-w-[44px] grid place-items-center"
          >
            <Icon n="X" s={20} />
          </button>
        </div>
        <div className="p-5 grid gap-4">
          <p className="text-[14px] text-muted">
            {x(
              `"${title}" সবার তালিকা থেকে সরে যাবে। বাইরে বিক্রি হয়ে থাকলে এটাই ঠিক উপায়, বিক্রির হিসাবে যোগ হবে না। পরে আবার সক্রিয় করা যাবে।`,
              `"${title}" will leave the public feed. If it sold outside HatBadal this is the right way, and it will not count as a sale. You can reactivate it later.`,
            )}
          </p>
          {pendingCount > 0 && (
            <p className="text-[14px]">
              {x(
                `অপেক্ষমাণ ${pendingCount}টি প্রস্তাব বাতিল হবে এবং ক্রেতারা নোটিফিকেশন পাবেন।`,
                `${pendingCount} pending proposal(s) will be declined and the buyers notified.`,
              )}
            </p>
          )}
          <div className="flex gap-2 justify-end">
            <Btn v="secondary" onClick={() => requestClose()}>
              {x("ক্যানসেল", "Cancel")}
            </Btn>
            <Btn
              st={acting ? "disabled" : "default"}
              onClick={onConfirm}
            >
              {x("সরিয়ে ফেলুন", "Close listing")}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
