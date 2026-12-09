// HatBodol — seller card. Public view shows only the first name,
// verification level and confirmed deals. Never a phone or address.

"use client";

import Link from "next/link";
import { Avatar, Verif } from "@/components/ui";
import { useT2, useLang } from "@/lib/i18n";

function levelNum(level: string): 0 | 1 | 2 {
  if (level === "L2") return 2;
  if (level === "L1") return 1;
  return 0;
}

export default function SellerCard({
  sellerId,
  name,
  firstName,
  deals,
  level,
}: {
  sellerId: string;
  name: string | null;
  firstName: string | null;
  deals: number;
  level: string;
}) {
  const x = useT2();
  const lang = useLang();
  const display = firstName ?? name ?? x("বিক্রেতা", "Seller");

  return (
    <Link
      href={`/user/${sellerId}`}
      className="bg-surface border border-line rounded-lg p-4 flex items-center gap-3 hover:border-accent"
    >
      <Avatar n={display} s={48} />
      <div className="flex-1">
        <b>{display}</b>
        <div className="text-[13px] text-muted">
          {lang === "bn"
            ? `${deals}টি নিশ্চিত লেনদেন`
            : `${deals} confirmed deals`}
        </div>
      </div>
      <Verif lv={levelNum(level)} />
    </Link>
  );
}
