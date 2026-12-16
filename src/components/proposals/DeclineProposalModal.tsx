// HatBodol — decline proposal modal, shared by every seller
// decline entry point (proposals received, my listings, listing
// detail). Optional reason the proposer will see, plus an optional
// per-listing block toggle. Confirming sends both to the caller.

"use client";

import { useModalA11y } from "@/components/ui/use-modal-a11y";
import { useOverlayExit } from "@/components/ui/use-overlay";
import { useState } from "react";
import { Btn, Field, Icon, P, Switch } from "@/components/ui";
import { useT2 } from "@/lib/i18n";
import { MAX_DECLINE_REASON_LENGTH } from "@/lib/proposal-rules";

export default function DeclineProposalModal({
  buyerName,
  acting,
  onClose,
  onConfirm,
}: {
  buyerName: string;
  acting: boolean;
  onClose: () => void;
  onConfirm: (reason: string, block: boolean) => void;
}) {
  const { closing, requestClose } = useOverlayExit(onClose);
  const { ref, onKeyDown } = useModalA11y(requestClose);
  const x = useT2();
  const [reason, setReason] = useState("");
  const [block, setBlock] = useState(false);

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
      <div className={`relative w-full md:w-auto md:max-w-md max-h-[88vh] overflow-y-auto bg-surface border border-line rounded-t-2xl md:rounded-xl shadow-xl ${closing ? "bottom-panel-exit" : "bottom-panel-enter"}`}>
        <div className="w-10 h-1 rounded-full bg-line mx-auto mt-2 md:hidden" />
        <div className="flex items-center justify-between px-5 h-14 border-b border-line">
          <h3 className="font-serif font-bold text-[17px]">
            {x("প্রস্তাব প্রত্যাখ্যান", "Decline proposal")}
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
              `${buyerName}-এর প্রস্তাবটি প্রত্যাখ্যান করা হবে। কারণ লিখলে তিনি তা দেখতে পাবেন।`,
              `${buyerName}'s proposal will be declined. If you write a reason, they will see it.`,
            )}
          </p>
          <Field
            label={x(
              "কারণ (ঐচ্ছিক)",
              "Reason (optional)",
            )}
          >
            <textarea
              value={reason}
              maxLength={MAX_DECLINE_REASON_LENGTH}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder={x(
                "যেমন: দামটা আরেকটু বাড়ালে ভালো হয়",
                "For example: a slightly higher offer would work",
              )}
              className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
            />
            <div className="text-right text-[12px] text-muted">
              <P v={reason.length} />/<P v={MAX_DECLINE_REASON_LENGTH} />
            </div>
          </Field>
          <div className="flex items-center gap-3 min-h-[44px] text-[14px]">
            <Switch on={block} onChange={setBlock} />
            <span>
              {x(
                "এই পোস্টে এই ব্যবহারকারীকে ব্লক করুন",
                "Block this user from this post",
              )}
              <span className="block text-[12px] text-muted">
                {x(
                  "তিনি এই লিস্টিংয়ে আর প্রস্তাব পাঠাতে পারবেন না। অন্য লিস্টিংয়ে পারবেন। পরে ব্লক তুলে নেওয়া যাবে।",
                  "They cannot propose on this listing again. Other listings are unaffected. You can unblock later.",
                )}
              </span>
            </span>
          </div>
          <div className="flex gap-2">
            <Btn full v="secondary" onClick={() => requestClose()}>
              {x("ক্যানসেল", "Cancel")}
            </Btn>
            <Btn
              full
              st={acting ? "disabled" : "default"}
              onClick={() => !acting && onConfirm(reason.trim(), block)}
            >
              {acting
                ? x("প্রত্যাখ্যান হচ্ছে", "Declining")
                : x("প্রত্যাখ্যান করুন", "Decline")}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
