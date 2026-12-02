"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Badge, Icon } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import DonationRow, { type Donation } from "./DonationRow";
import PublicMeter from "./PublicMeter";

const DONATIONS: Donation[] = [
  { id: "d1", sender: "01711-223344", trx: "9H4K2LMQ1A", amount: 50, time: ["১০ মিনিট", "10 min"], status: "pending" },
  { id: "d2", sender: "01811-556677", trx: "7Q2W8ZXN3B", amount: 100, time: ["২ ঘণ্টা", "2 hours"], status: "pending" },
  { id: "d3", sender: "01911-889900", trx: "3M5T6VBN8C", amount: 20, time: ["১ দিন", "1 day"], status: "pending" },
];

export default function AdminDonations() {
  const x = useT2();
  const [items, setItems] = useState(DONATIONS);
  const [cost, setCost] = useState("1200");
  const [collected, setCollected] = useState("450");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const setStatus = (id: string, status: Donation["status"], msg: string) => {
    setItems((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
    setToast(msg);
  };

  const verify = (id: string) =>
    setStatus(id, "verified", x("যাচাইকৃত", "Verified"));
  const reject = (id: string) =>
    setStatus(id, "rejected", x("বাতিল", "Rejected"));

  const c = Number(cost) || 0;
  const p = Number(collected) || 0;
  const pct = c > 0 ? Math.min(100, Math.round((p / c) * 100)) : 0;
  const pending = items.filter((d) => d.status === "pending");

  return (
    <div>
      <AdminTitle
        title={x("অনুদান যাচাই", "Donation Verification")}
        sub={x("বিকাশ ট্রানজেকশন যাচাই করুন", "Verify bKash transactions")}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-3">
          {pending.length === 0 ? (
            <Card className="text-center py-10 text-muted">
              {x("কোনো অপেক্ষমাণ অনুদান নেই", "No pending donations")}
            </Card>
          ) : (
            pending.map((d) => (
              <DonationRow
                key={d.id}
                donation={d}
                onVerify={verify}
                onReject={reject}
              />
            ))
          )}

          <Card className="grid gap-2">
            <div className="text-[13px] font-medium">
              {x("সাম্প্রতিক যাচাই", "Recently verified")}
            </div>
            {items.filter((d) => d.status !== "pending").length === 0 ? (
              <div className="text-[13px] text-muted">
                {x("এখনো কিছু নেই।", "Nothing yet.")}
              </div>
            ) : (
              items
                .filter((d) => d.status !== "pending")
                .map((d) => (
                  <div key={d.id} className="flex justify-between items-center">
                    <span className="font-mono text-[13px]">{d.trx}</span>
                    {d.status === "verified" ? (
                      <Badge t="ok" icon="Check">
                        {x("যাচাইকৃত", "Verified")}
                      </Badge>
                    ) : (
                      <Badge t="mute">{x("বাতিল", "Rejected")}</Badge>
                    )}
                  </div>
                ))
            )}
          </Card>
        </div>

        <PublicMeter
          cost={cost}
          collected={collected}
          pct={pct}
          onCostChange={setCost}
          onCollectedChange={setCollected}
          onPublish={() => setToast(x("প্রকাশ করা হয়েছে", "Published"))}
        />
      </div>

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
