// HatBadal — post flow, step 4: area. The cascade reports the chosen
// AREA slug upward; the post is rejected server-side unless that area
// is effectively enabled.

"use client";

import { useT2 } from "@/lib/i18n";
import { CascadeLocation } from "@/components/ui";

export default function LocationStep({
  onAreaChange,
  areaSlug,
  areaLabel,
}: {
  onAreaChange: (slug: string) => void;
  areaSlug: string;
  areaLabel?: string;
}) {
  const x = useT2();
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("এলাকা", "Location")}
      </h2>
      <CascadeLocation onAreaChange={onAreaChange} />
      <p className="text-[13px] text-muted">
        {x(
          "শুধু এলাকা দেখানো হবে, নির্দিষ্ট ঠিকানা নয়।",
          "Only the area is shown, not your exact address.",
        )}
      </p>
      {!areaSlug && (
        <p className="text-[13px] text-muted">
          {x(
            "পোস্ট করতে এলাকা লাগবে। এলাকা চালু না থাকলে অ্যাডমিন চালু করা পর্যন্ত অপেক্ষা করুন, তারপর এখানে বেছে নিন।",
            "Posting needs an area. If no area is active yet, wait until an admin enables one, then choose it here.",
          )}
        </p>
      )}
      {areaSlug && (
        <p className="text-[13px] text-accent">
          {x("নির্বাচিত এলাকা", "Selected area")}: {areaLabel || areaSlug}
        </p>
      )}
    </>
  );
}
