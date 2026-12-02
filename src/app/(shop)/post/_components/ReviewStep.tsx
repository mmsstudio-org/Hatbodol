"use client";

import { useT2 } from "@/lib/i18n";
import { Banner, Check, ListingCard, type Listing } from "@/components/ui";

export default function ReviewStep({ preview }: { preview: Listing }) {
  const x = useT2();
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("পর্যালোচনা", "Review")}
      </h2>
      <ListingCard d={preview} list />
      <Banner t="info">
        {x(
          "নতুন ব্যবহারকারী হিসেবে আপনার পোস্ট পর্যালোচনা হবে।",
          "As a new user your post will be reviewed.",
        )}
      </Banner>
      <Check on label={x("নিয়ম মানছি", "I accept the rules")} />
    </>
  );
}
