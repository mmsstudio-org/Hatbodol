"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { LISTINGS } from "@/lib/data";
import { Badge, Btn, Icon } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import ReviewCard, { type QueueItem } from "./ReviewCard";

const QUEUE: QueueItem[] = [
  { id: "q1", listingId: "hsc-physics-1", seller: ["রাফি", "Rafi"], level: 1, flag: ["দাম সন্দেহজনক", "Suspicious price"] },
  { id: "q2", listingId: "class-9-math", seller: ["তানজিলা", "Tanzila"], level: 2, flag: ["বিশ্বস্ত বিক্রেতা", "Trusted seller"] },
  { id: "q3", listingId: "admission-mcq", seller: ["সাকিব", "Sakib"], level: 0, flag: ["নিষিদ্ধ শব্দ", "Forbidden word"] },
  { id: "q4", listingId: "bcs-preli", seller: ["মিম", "Mim"], level: 1, flag: ["কোনো সমস্যা নেই", "No issue found"] },
];

export default function AdminReview() {
  const x = useT2();
  const [items, setItems] = useState(QUEUE);
  const [selected, setSelected] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const resolve = (ids: string[], msg: string) => {
    setItems((prev) => prev.filter((i) => !ids.includes(i.id)));
    setSelected((prev) => prev.filter((id) => !ids.includes(id)));
    setToast(msg);
  };

  const toggle = (id: string) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
    );

  const approve = (id: string) =>
    resolve([id], x("অনুমোদিত হয়েছে", "Approved"));
  const requestEdit = (id: string) =>
    resolve([id], x("সম্পাদনার অনুরোধ পাঠানো হয়েছে", "Edit requested"));
  const reject = (id: string) =>
    resolve([id], x("প্রত্যাখ্যান করা হয়েছে", "Rejected"));

  return (
    <div>
      <AdminTitle
        title={x("পর্যালোচনা প্যানেল", "Review Panel")}
        sub={x("নতুন বিজ্ঞাপন অনুমোদন করুন", "Approve new listings")}
        actions={
          <>
            <Badge t="warn" icon="Timer">
              {x("এসএলএ ২৪ ঘণ্টা", "SLA 24h")}
            </Badge>
            <Btn
              size="sm"
              v="secondary"
              icon="CheckCheck"
              st={selected.length ? "default" : "disabled"}
              onClick={() =>
                selected.length &&
                resolve(selected, x("নির্বাচিতগুলো অনুমোদিত", "Selected approved"))
              }
            >
              {x("বাল্ক অনুমোদন", "Bulk approve")}
            </Btn>
          </>
        }
      />

      {items.length === 0 ? (
        <Card className="text-center py-12 grid gap-2 justify-items-center">
          <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
            <Icon n="Inbox" s={24} />
          </span>
          <div className="font-serif font-bold text-[17px]">
            {x("পর্যালোচনা সারি খালি", "Review queue empty")}
          </div>
          <p className="text-[14px] text-muted">
            {x("সব বিজ্ঞাপন পর্যালোচনা হয়ে গেছে।", "All listings have been reviewed.")}
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {items.map((q) => {
            const l = LISTINGS.find((l2) => l2.id === q.listingId)!;
            const checked = selected.includes(q.id);
            return (
              <ReviewCard
                key={q.id}
                item={q}
                listing={l}
                checked={checked}
                onToggle={toggle}
                onApprove={approve}
                onEdit={requestEdit}
                onReject={reject}
              />
            );
          })}
        </div>
      )}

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
