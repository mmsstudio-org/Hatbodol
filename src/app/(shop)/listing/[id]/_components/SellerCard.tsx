"use client";

import { Avatar, Verif, type Listing } from "@/components/ui";
import { useT2, useLang } from "@/lib/i18n";

export default function SellerCard({ d }: { d: Listing }) {
  const x = useT2();
  const lang = useLang();

  return (
    <div className="bg-surface border border-line rounded-lg p-4 flex items-center gap-3">
      <Avatar n={x(d.sellerName[0], d.sellerName[1])} s={48} />
      <div className="flex-1">
        <b>{x(d.sellerName[0], d.sellerName[1])}</b>
        <div className="text-[13px] text-muted">
          {lang === "bn"
            ? `${d.sellerDeals}টি নিশ্চিত লেনদেন`
            : `${d.sellerDeals} confirmed deals`}
        </div>
      </div>
      <Verif lv={d.sellerLevel} />
    </div>
  );
}
