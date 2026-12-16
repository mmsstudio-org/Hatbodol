// HatBodol — revert a sold listing back to Active, shared by the
// seller (my listings, listing detail) and admin surfaces. Reason
// is optional and shown to the buyer. When the buyer marked it
// sold, the block switch shows and defaults ON; the caller can
// turn it off. A seller-marked sale shows no switch and blocks
// nobody.

"use client";

import { useModalA11y } from "@/components/ui/use-modal-a11y";
import { useOverlayExit } from "@/components/ui/use-overlay";
import { useState } from "react";
import { Btn, Field, Icon, Switch } from "@/components/ui";
import { useT2 } from "@/lib/i18n";

/** Shown instead of an enabled revert button once the admin-set
 *  revert window (default 72 hours) has passed. */
export function SoldRevertExpiredNote() {
  const x = useT2();
  return (
    <p className="text-[13px] text-muted">
      {x(
        "বিক্রি ফিরিয়ে Active করার সময় শেষ হয়ে গেছে। বিক্রি সম্পন্ন হওয়ার নির্দিষ্ট সময়ের মধ্যেই শুধু ফেরানো যায়।",
        "The time to revert this sale has passed. A sold listing can only be reverted within the set window after the sale.",
      )}
    </p>
  );
}

export default function RevertSoldModal({
  title,
  buyerMarkedSold,
  acting,
  onClose,
  onConfirm,
}: {
  title: string;
  buyerMarkedSold: boolean;
  acting: boolean;
  onClose: () => void;
  onConfirm: (reason: string, blockBuyer: boolean) => void;
}) {
  const { closing, requestClose } = useOverlayExit(onClose);
  const { ref, onKeyDown } = useModalA11y(requestClose);
  const x = useT2();
  const [reason, setReason] = useState("");
  const [blockBuyer, setBlockBuyer] = useState(true);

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
      <div className={`relative w-full md:w-[28rem] max-h-[88vh] overflow-y-auto bg-surface border border-line rounded-t-2xl md:rounded-xl shadow-xl ${closing ? "bottom-panel-exit" : "bottom-panel-enter"}`}>
        <div className="w-10 h-1 rounded-full bg-line mx-auto mt-2 md:hidden" />
        <div className="flex items-center justify-between px-5 h-14 border-b border-line">
          <h3 className="font-serif font-bold text-[17px]">
            {x("বিক্রি ফিরিয়ে Active করুন", "Revert sale to Active")}
          </h3>
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => requestClose()}
            className="cursor-pointer text-muted"
          >
            <Icon n="X" s={20} />
          </button>
        </div>
        <div className="p-5 grid gap-4">
          <p className="text-[14px] text-muted">
            {x(
              `"${title}" আবার Active হবে এবং নতুন প্রস্তাব আসতে পারবে। আগের প্রস্তাবটি ফিরবে না।`,
              `"${title}" will become Active again and can take new proposals. The old proposal will not be restored.`,
            )}
          </p>
          {buyerMarkedSold && (
            <p className="text-[14px]">
              {x(
                "ক্রেতা নিজে বিক্রি সম্পন্ন চিহ্নিত করেছিলেন।",
                "The buyer marked this sale complete themselves.",
              )}
            </p>
          )}
          <Field label={x("কারণ (ঐচ্ছিক)", "Reason (optional)")}>
            <textarea
              value={reason}
              maxLength={300}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder={x(
                "যেমন: ক্রেতা আসেননি, লেনদেন হয়নি",
                "For example: the buyer never showed up, no deal happened",
              )}
              className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
            />
          </Field>
          {buyerMarkedSold && (
            <div className="flex items-center gap-3 min-h-[44px] text-[14px]">
              <Switch on={blockBuyer} onChange={setBlockBuyer} />
              <span className="flex-1">
                {x(
                  "এই ক্রেতাকে এই লিস্টিং থেকে ব্লক করুন",
                  "Block this buyer from this listing",
                )}
                <span className="block text-[12.5px] text-muted">
                  {x(
                    "ব্লক থাকলে তিনি এই লিস্টিংয়ে আবার প্রস্তাব দিতে পারবেন না। পরে ব্লক তোলা যাবে।",
                    "While blocked they cannot propose on this listing again. You can unblock later.",
                  )}
                </span>
              </span>
            </div>
          )}
          <div className="flex gap-2 justify-end">
            <Btn v="secondary" onClick={() => requestClose()}>
              {x("ক্যানসেল", "Cancel")}
            </Btn>
            <Btn
              st={acting ? "disabled" : "default"}
              onClick={() => onConfirm(reason.trim(), blockBuyer)}
            >
              {x("Active করুন", "Make Active")}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
