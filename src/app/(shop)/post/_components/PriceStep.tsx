"use client";

import { num, useLang, useT2 } from "@/lib/i18n";
import { LISTING_PRICE_MAX_BDT } from "@/lib/listing-limits";
import { Field } from "@/components/ui";

export default function PriceStep({
  price,
  setPrice,
  original,
  setOriginal,
  /** Phase 4: giveaway is always free, price 0, no price input. */
  isFree = false,
  /** Phase 4: override the price label, e.g. monthly rent. */
  priceLabel,
}: {
  price: string;
  setPrice: (v: string) => void;
  original: string;
  setOriginal: (v: string) => void;
  isFree?: boolean;
  priceLabel?: string;
}) {
  const x = useT2();
  const lang = useLang();
  const digits = (v: string) => v.replace(/[^0-9]/g, "").slice(0, 6);
  if (isFree) {
    return (
      <>
        <h2 className="font-serif font-bold text-[20px]">
          {x("দাম", "Price")}
        </h2>
        <p className="text-[14px] text-muted">
          {x(
            "ফ্রি দিচ্ছি মানে সম্পূর্ণ ফ্রি। দাম ০ টাকা, কিছু লিখতে হবে না।",
            "Giveaway means completely free. Price is 0, nothing to enter.",
          )}
        </p>
      </>
    );
  }
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("দাম", "Price")}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <Field label={priceLabel ?? x("আপনার দাম (টাকা)", "Your price (BDT)")} hint={x(`সর্বোচ্চ ${num(LISTING_PRICE_MAX_BDT, lang)} টাকা`, `Maximum ${LISTING_PRICE_MAX_BDT} BDT`)}>
          <input
            value={price}
            onChange={(e) => setPrice(digits(e.target.value))}
            inputMode="numeric"
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </Field>
        <Field label={x("নতুন দাম (টাকা)", "Original price (BDT)")} hint={x(`সর্বোচ্চ ${num(LISTING_PRICE_MAX_BDT, lang)} টাকা`, `Maximum ${LISTING_PRICE_MAX_BDT} BDT`)}>
          <input
            value={original}
            onChange={(e) => setOriginal(digits(e.target.value))}
            inputMode="numeric"
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </Field>
      </div>
    </>
  );
}
