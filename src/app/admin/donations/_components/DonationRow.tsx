"use client";

import { useT2 } from "@/lib/i18n";
import { Btn } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export interface Donation {
  id: string;
  sender: string;
  trx: string;
  amount: number;
  time: [string, string];
  status: "pending" | "verified" | "rejected";
}

export default function DonationRow({
  donation,
  onVerify,
  onReject,
}: {
  donation: Donation;
  onVerify: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const x = useT2();

  return (
    <Card className="flex items-center gap-3 flex-wrap">
      <div className="flex-1 min-w-0">
        <div className="font-semibold">{donation.sender}</div>
        <div className="text-[12px] text-muted font-mono">{donation.trx}</div>
      </div>
      <div className="text-right">
        <div className="font-serif font-bold">
          ৳{donation.amount}
        </div>
        <div className="text-[12px] text-muted">
          {x(donation.time[0], donation.time[1])} {x("আগে", "ago")}
        </div>
      </div>
      <div className="flex gap-2">
        <Btn
          size="sm"
          onClick={() => onVerify(donation.id)}
        >
          {x("যাচাই", "Verify")}
        </Btn>
        <Btn
          size="sm"
          v="secondary"
          onClick={() => onReject(donation.id)}
        >
          {x("বাতিল", "Reject")}
        </Btn>
      </div>
    </Card>
  );
}
