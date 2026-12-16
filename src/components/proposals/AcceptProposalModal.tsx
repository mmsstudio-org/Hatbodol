"use client";

// HatBodol - seller accept/reserve modal. The seller may add a
// short note for the buyer and choose whether to share their
// account phone. Buyer contact is shared back to the seller on
// accept, so both sides can talk by phone. There is no chat.

import { useModalA11y } from "@/components/ui/use-modal-a11y";
import { useOverlayExit } from "@/components/ui/use-overlay";
import { useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Avatar, Btn, Field, Icon, Switch } from "@/components/ui";

export default function AcceptProposalModal({
  buyerName,
  buyerImage,
  acting,
  onClose,
  onConfirm,
}: {
  buyerName: string;
  buyerImage?: string | null;
  acting: boolean;
  onClose: () => void;
  onConfirm: (sellerNote: string, sellerShareContact: boolean) => void;
}) {
  const { closing, requestClose } = useOverlayExit(onClose);
  const { ref, onKeyDown } = useModalA11y(requestClose);
  const x = useT2();
  const [note, setNote] = useState("");
  const [shareContact, setShareContact] = useState(true);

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
      <div className={`relative w-full md:w-auto md:min-w-[28rem] max-h-[88vh] overflow-y-auto bg-surface border border-line rounded-t-2xl md:rounded-xl shadow-xl ${closing ? "bottom-panel-exit" : "bottom-panel-enter"}`}>
        <div className="flex items-center justify-between px-5 h-14 border-b border-line">
          <h3 className="font-serif font-bold text-[17px]">
            {x("প্রস্তাব গ্রহণ করুন", "Accept proposal")}
          </h3>
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => requestClose()}
            className="cursor-pointer text-muted min-w-11 min-h-11 grid place-items-center"
          >
            <Icon n="X" s={20} />
          </button>
        </div>
        <div className="p-5 grid gap-4">
          <div className="flex items-center gap-3 bg-surface2 rounded-lg p-3">
            <Avatar n={buyerName} s={44} img={buyerImage ?? null} />
            <div className="min-w-0">
              <b className="block truncate">{buyerName}</b>
              <span className="text-[13px] text-muted">
                {x(
                  "গ্রহণ করলে ৭২ ঘণ্টার জন্য রিজার্ভ হবে এবং দুই পক্ষের যোগাযোগ শেয়ার হবে।",
                  "Accepting reserves this buyer for 72 hours and shares contact details between both sides.",
                )}
              </span>
            </div>
          </div>

          <Field
            label={x(
              "ক্রেতার জন্য নোট (ঐচ্ছিক)",
              "Note for the buyer (optional)",
            )}
          >
            <textarea
              value={note}
              maxLength={300}
              rows={3}
              onChange={(e) => setNote(e.target.value)}
              placeholder={x(
                "যেমন: কাল বিকালে টাউন হলের সামনে থাকব।",
                "For example: I will be near Town Hall tomorrow afternoon.",
              )}
              className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
            />
          </Field>

          <div className="flex items-center gap-3 min-h-11 text-[14px]">
            <Switch on={shareContact} onChange={setShareContact} />
            <span>
              {x(
                "আমার ফোন নম্বর ক্রেতার সঙ্গে শেয়ার করুন",
                "Share my phone number with the buyer",
              )}
            </span>
          </div>
          <p className="text-[12px] text-muted leading-relaxed">
            {shareContact
              ? x(
                  "ক্রেতা শুধু এই প্রস্তাবের জন্য আপনার নম্বর দেখতে পাবেন। সবার জন্য প্রকাশ্যে দেখানো হবে না।",
                  "Only this buyer will see your number for this proposal. It is never shown publicly.",
                )
              : x(
                  "নম্বর শেয়ার হবে না। ক্রেতা শুধু আপনার নোট আর সাক্ষাতের তথ্য দেখতে পাবেন।",
                  "Your number will not be shared. The buyer will only see your note and the meetup details.",
                )}
          </p>

          <div className="flex gap-2">
            <Btn
              v="secondary"
              full
              size="lg"
              st={acting ? "disabled" : "default"}
              onClick={() => requestClose()}
            >
              {x("ক্যানসেল", "Cancel")}
            </Btn>
            <Btn
              full
              size="lg"
              icon="BadgeCheck"
              st={acting ? "disabled" : "default"}
              onClick={() => !acting && onConfirm(note.trim(), shareContact)}
            >
              {acting
                ? x("গ্রহণ হচ্ছে", "Accepting")
                : x("গ্রহণ ও রিজার্ভ করুন", "Accept and reserve")}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
