"use client";

import { Btn, Modal } from "@/components/ui";
import { useT2 } from "@/lib/i18n";

export default function ReportModal({
  reportReason,
  setReportReason,
  onClose,
  onSubmit,
}: {
  reportReason: number;
  setReportReason: (i: number) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const x = useT2();

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={onClose}
        className="absolute inset-0 bg-ink/45"
      />
      <div className="relative w-full max-w-md">
        <Modal
          title={x("বিজ্ঞাপন রিপোর্ট করুন", "Report listing")}
          foot={
            <>
              <Btn v="ghost" onClick={onClose}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn v="danger" onClick={onSubmit}>
                {x("রিপোর্ট", "Report")}
              </Btn>
            </>
          }
        >
          {[
            x("দাম সন্দেহজনক", "Suspicious price"),
            x("ফোন/ঠিকানা আছে", "Phone/address present"),
            x("নকল বই", "Fake book"),
            x("নিরাপত্তা সমস্যা", "Safety issue"),
          ].map((r, i) => (
            <button
              type="button"
              key={r}
              onClick={() => setReportReason(i)}
              className="flex gap-2 items-center min-h-9 text-left cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded-full border ${
                  reportReason === i
                    ? "border-accent border-[6px]"
                    : "border-muted"
                }`}
              />
              {r}
            </button>
          ))}
        </Modal>
      </div>
    </div>
  );
}
