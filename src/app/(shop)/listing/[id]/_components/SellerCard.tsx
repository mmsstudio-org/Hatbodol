// HatBodol — seller card. Public view shows only the first name,
// phone-verified status and confirmed deals. Never a phone or address.

"use client";

import Link from "next/link";
import { Avatar, PhoneVerifiedBadge, SellerTrustBadge } from "@/components/ui";
import { useT2, useLang } from "@/lib/i18n";

export default function SellerCard({
  sellerId,
  name,
  firstName,
  image,
  deals,
  phoneVerified,
  trusted,
}: {
  sellerId: string;
  name: string | null;
  firstName: string | null;
  image?: string | null;
  deals: number;
  phoneVerified: boolean;
  trusted: boolean;
}) {
  const x = useT2();
  const lang = useLang();
  const display = firstName ?? name ?? x("বিক্রেতা", "Seller");

  return (
    <Link
      href={`/user/${sellerId}`}
      className="bg-surface border border-line rounded-lg p-4 flex items-center gap-3 hover:border-accent"
    >
      <Avatar n={display} s={48} img={image ?? null} />
      <div className="flex-1">
        <b>{display}</b>
        <div className="text-[13px] text-muted">
          {lang === "bn"
            ? `${String(deals).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯"[+c])}টি নিশ্চিত লেনদেন`
            : `${deals} confirmed deals`}
        </div>
      </div>
      <span className="flex flex-col items-end gap-1">
        <SellerTrustBadge trusted={trusted} />
        <PhoneVerifiedBadge verified={phoneVerified} />
      </span>
    </Link>
  );
}
