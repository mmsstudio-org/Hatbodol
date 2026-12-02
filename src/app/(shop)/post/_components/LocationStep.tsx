"use client";

import { useT2 } from "@/lib/i18n";
import { CascadeLocation } from "@/components/ui";

export default function LocationStep() {
  const x = useT2();
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("এলাকা", "Location")}
      </h2>
      <CascadeLocation />
      <p className="text-[13px] text-muted">
        {x(
          "শুধু এলাকা দেখানো হবে, নির্দিষ্ট ঠিকানা নয়।",
          "Only the area is shown, not your exact address.",
        )}
      </p>
    </>
  );
}
