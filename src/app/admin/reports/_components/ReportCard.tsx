// HatBodol — one report card, real report data.
// Actions: dismiss, resolve with a note, hide the reported listing,
// unbind the reported user's phone (phone_misuse only), suspend the
// reported user. Resolved reports show the action taken.

"use client";

import Link from "next/link";
import { useT2 } from "@/lib/i18n";
import { Badge, Banner, Btn, Icon } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";
import { ListingThumb } from "@/components/ui/BookCover";
import type { ReportItem } from "./AdminReports";

export const REASON_LABELS: Record<string, [string, string]> = {
  suspicious_price: ["দাম সন্দেহজনক", "Suspicious price"],
  phone_or_address: ["ফোন/ঠিকানা আছে", "Phone/address present"],
  fake_book: ["নকল বই", "Fake book"],
  safety_issue: ["নিরাপত্তা সমস্যা", "Safety issue"],
  phone_misuse: ["অন্যের ফোন নম্বর ব্যবহার", "Using someone else's phone"],
  other: ["অন্যান্য", "Other"],
  support_account: ["সাহায্য: অ্যাকাউন্ট", "Support: account"],
  support_listing: ["সাহায্য: লিস্টিং", "Support: listing"],
  support_tutor: ["সাহায্য: টিউটর", "Support: tutor"],
  support_payment: ["সাহায্য: পেমেন্ট", "Support: payment"],
  support_bug: ["সাহায্য: বাগ", "Support: bug"],
  support_other: ["সাহায্য: অন্যান্য", "Support: other"],
};

export default function ReportCard({
  report,
  onDismiss,
  onResolve,
  onHideListing,
  onUnbindPhone,
  onSuspendUser,
  onWarnUser,
  onListingAction,
}: {
  report: ReportItem;
  onDismiss: (id: string) => void;
  onResolve: (id: string) => void;
  onHideListing: (id: string) => void;
  onUnbindPhone: (id: string) => void;
  onSuspendUser: (id: string) => void;
  onWarnUser: (id: string) => void;
  onListingAction: (id: string, action: "delete" | "reject") => void;
}) {
  const x = useT2();
  const label = REASON_LABELS[report.reason] ?? REASON_LABELS.other;
  const open = report.status === "OPEN";

  return (
    <Card className="grid gap-3">
      <div className="flex items-start justify-between gap-2">
        {report.listingId && (
          <ListingThumb
            coverUrl={report.listingCoverUrl}
            module={report.listingModule}
            title={report.listingTitle ?? ""}
            author={report.listingAuthor}
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="text-[13px] text-muted">
            {report.reporterName} →{" "}
            {report.listingId ? (
              <Link
                href={`/listing/${report.listingSlug ?? report.listingId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline font-medium text-ink"
              >
                {report.listingTitle}
              </Link>
            ) : (
              report.targetUserName
            )}
          </div>
          <b className="text-[15px]">{x(label[0], label[1])}</b>
        </div>
        <div className="flex gap-1.5 flex-wrap justify-end">
          <Badge t={report.priority === "URGENT" ? "bad" : "mute"} icon={report.priority === "URGENT" ? "Siren" : undefined}>
            {report.priority === "URGENT" ? x("জরুরি", "Urgent") : x("সাধারণ", "Normal")}
          </Badge>
          <Badge
            t={report.status === "OPEN" ? "info" : report.status === "ACTION_TAKEN" ? "ok" : "mute"}
          >
            {report.status === "OPEN"
              ? x("খোলা", "Open")
              : report.status === "ACTION_TAKEN"
                ? x("সমাধান", "Resolved")
                : report.status === "DISMISSED"
                  ? x("খারিজ", "Dismissed")
                  : x("এসকেলেটেড", "Escalated")}
          </Badge>
        </div>
      </div>

      {(report.contactEmail || report.contactPhone) && (
        <div className="text-[13px] text-muted">
          {[report.contactEmail, report.contactPhone].filter(Boolean).join(" · ")}
        </div>
      )}
      {report.details && (
        <div className="text-[14px] bg-surface2 rounded p-2">
          {x("বিবরণ", "Details")}: “{report.details}”
        </div>
      )}

      {report.actionTaken && (
        <div className="text-[13px] text-muted">
          {x("যা করা হয়েছে", "Action taken")}: {report.actionTaken}
          {report.resolvedByName ? ` · ${report.resolvedByName}` : ""}
        </div>
      )}

      {report.priority === "URGENT" && open && (
        <Banner t="bad">
          {x(
            "জরুরি রিপোর্ট, আগে দেখুন",
            "Urgent report, review this first",
          )}
        </Banner>
      )}

      <div className="flex gap-2 flex-wrap">
        {report.listingId && (
          <Link
            href={`/listing/${report.listingSlug ?? report.listingId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-[13px] font-semibold text-accent-c"
          >
            <Icon n="ExternalLink" s={15} />
            {x("Product খুলুন, action নিন", "Open product, take action")}
          </Link>
        )}
      </div>

      {open && (
        <div className="flex gap-2 flex-wrap">
          <Btn size="sm" v="secondary" onClick={() => onDismiss(report.id)}>
            {x("খারিজ", "Dismiss")}
          </Btn>
          <Btn size="sm" onClick={() => onResolve(report.id)}>
            {x("সমাধান করুন", "Resolve")}
          </Btn>
          {report.listingId && (
            <Btn size="sm" v="secondary" onClick={() => onHideListing(report.id)}>
              {x("লিস্টিং লুকান", "Hide listing")}
            </Btn>
          )}
          {report.listingId && (
            <Btn size="sm" v="secondary" onClick={() => onListingAction(report.id, "reject")}>
              {x("লিস্টিং বাতিল করুন", "Reject listing")}
            </Btn>
          )}
          {report.listingId && (
            <Btn size="sm" v="danger" onClick={() => onListingAction(report.id, "delete")}>
              {x("লিস্টিং মুছুন", "Delete listing")}
            </Btn>
          )}
          {report.reason === "phone_misuse" && report.targetUserId && report.targetUserPhone && (
            <Btn size="sm" v="secondary" onClick={() => onUnbindPhone(report.id)}>
              {x("ফোন সরান", "Remove phone")}
            </Btn>
          )}
          {report.targetUserId && (
            <Btn size="sm" v="secondary" onClick={() => onWarnUser(report.id)}>
              {x("বিক্রেতাকে সতর্ক করুন", "Warn seller")}
            </Btn>
          )}
          {report.targetUserId && (
            <Btn size="sm" v="danger" onClick={() => onSuspendUser(report.id)}>
              {x("ব্যবহারকারী বন্ধ করুন", "Suspend user")}
            </Btn>
          )}
        </div>
      )}
    </Card>
  );
}
