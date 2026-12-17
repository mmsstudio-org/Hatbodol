// HatBadal — report a listing. The submit posts to /api/reports;
// the report lands in Admin > Reports for review.

"use client";

import { Btn, Modal } from "@/components/ui";
import { useT2 } from "@/lib/i18n";

export const REPORT_REASONS = [
  "suspicious_price",
  "phone_or_address",
  "fake_book",
  "safety_issue",
] as const;

export default function ReportModal({
  reportReason,
  setReportReason,
  reportDetails,
  setReportDetails,
  onClose,
  onSubmit,
}: {
  reportReason: number;
  setReportReason: (i: number) => void;
  reportDetails: string;
  setReportDetails: (s: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const x = useT2();

  return (
    <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={onClose}
        className="absolute inset-0 bg-black/50"
      />
      <div className="relative w-full max-w-md">
        <Modal
          onClose={onClose}
          closeLabel={x("বন্ধ", "Close")}
          title={x("লিস্টিং রিপোর্ট করুন", "Report listing")}
          foot={
            <>
              <Btn v="ghost" onClick={onClose}>
                {x("ক্যানসেল", "Cancel")}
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
          <textarea
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder={x("বিস্তারিত লিখুন (ঐচ্ছিক)", "Add details (optional)")}
            rows={3}
            className="w-full mt-3 px-3 py-2 rounded-lg bg-surface border border-line outline-none text-[14px] focus:border-accent"
          />
        </Modal>
      </div>
    </div>
  );
}
