// HatBadal — one donor row: who gave, the TrxID, admin-only
// amount and server-verified state, the donor's account email
// (admin only, never public) and when.

"use client";

import { useT2, useLang } from "@/lib/i18n";
import { Badge, Money } from "@/components/ui";
import { Card, formatAdminDateTime } from "@/app/admin/_components/AdminUI";
import type { DonationItem } from "./AdminDonations";

export default function DonationRow({ donation }: { donation: DonationItem }) {
  const x = useT2();
  const lang = useLang();
  const when = formatAdminDateTime(donation.createdAt, lang);

  return (
    <Card className="flex items-center gap-3 flex-wrap">
      <div className="flex-1 min-w-0">
        <div className="font-semibold">
          {donation.senderName ||
            donation.donorName ||
            x("নাম প্রকাশে অনিচ্ছুক", "Anonymous")}
        </div>
        {donation.donorEmail && (
          <div className="text-[12px] text-muted truncate">{donation.donorEmail}</div>
        )}
        <div className="text-[12px] text-muted font-mono">TrxID: {donation.trxId}</div>
        <div className="text-[12px] text-muted">
          {donation.amount !== null ? (
            <>
              {x("পরিমাণ", "Amount")}:{" "}
              <b className="text-ink tabular-nums">
                <Money v={donation.amount} />
              </b>
            </>
          ) : (
            x("পরিমাণ সংরক্ষিত নেই", "No amount recorded")
          )}
          {" · "}
          {donation.verifiedAt
            ? x("সার্ভার থেকে যাচাই করা", "Server verified")
            : x("সার্ভার যাচাই হয়নি", "Not server verified")}
        </div>
      </div>
      <div className="grid justify-items-end gap-1 text-right">
        <Badge t={donation.status === "VERIFIED" ? "ok" : "warn"}>
          {donation.status === "VERIFIED"
            ? x("যাচাইকৃত", "Verified")
            : donation.status === "PENDING"
              ? x("অপেক্ষমাণ", "Pending")
              : x("প্রত্যাখ্যাত", "Rejected")}
        </Badge>
        <div className="text-[12px] text-muted">{when}</div>
      </div>
    </Card>
  );
}
