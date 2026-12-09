// HatBodol — one donation row, real donation data.

"use client";

import { useT2, useLang, num } from "@/lib/i18n";
import { Badge, Btn } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";
import type { DonationItem } from "./AdminDonations";

export default function DonationRow({
  donation,
  onVerify,
  onReject,
}: {
  donation: DonationItem;
  onVerify: (id: string) => void;
  onReject: (id: string) => void;
}) {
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
          {donation.senderName || donation.donorName || donation.senderNumber}
        </div>
        <div className="text-[12px] text-muted font-mono">{donation.trxId}</div>
        <div className="text-[12px] text-muted">{donation.senderNumber}</div>
      </div>
      <div className="text-right">
        <div className="font-serif font-bold">
          ৳{lang === "bn" ? num(donation.amount, "bn") : donation.amount}
        </div>
        <div className="text-[12px] text-muted">{when}</div>
      </div>
      {donation.status === "PENDING" ? (
        <div className="flex gap-2">
          <Btn size="sm" onClick={() => onVerify(donation.id)}>
            {x("যাচাই", "Verify")}
          </Btn>
          <Btn size="sm" v="secondary" onClick={() => onReject(donation.id)}>
            {x("বাতিল", "Reject")}
          </Btn>
        </div>
      ) : donation.status === "VERIFIED" ? (
        <Badge t="ok" icon="Check">
          {x("যাচাইকৃত", "Verified")}
        </Badge>
      ) : (
        <Badge t="mute">{x("বাতিল", "Rejected")}</Badge>
      )}
    </Card>
  );
}
