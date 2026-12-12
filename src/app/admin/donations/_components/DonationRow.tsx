// HatBodol — one donor row: who gave, the TrxID, the donor's
// account email (admin only, never public) and when.

"use client";

import { useT2, useLang } from "@/lib/i18n";
import { Card } from "@/app/admin/_components/AdminUI";
import type { DonationItem } from "./AdminDonations";

export default function DonationRow({ donation }: { donation: DonationItem }) {
  const x = useT2();
  const lang = useLang();
  const when = new Date(donation.createdAt).toLocaleString(
    lang === "bn" ? "bn-BD" : "en-GB",
    { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" },
  );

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
      </div>
      <div className="text-right">
        <div className="text-[12px] text-muted">{when}</div>
      </div>
    </Card>
  );
}
