// HatBodol — my listings tabs: active, reserved, sold, review,
// assumed-sold / expired.

"use client";

import { useT2 } from "@/lib/i18n";
import { Tabs } from "@/components/ui";

export default function MyListingsTabs({
  tab,
  onChange,
  counts,
}: {
  tab: number;
  onChange: (i: number) => void;
  counts: number[];
}) {
  const x = useT2();

  return (
    <Tabs
      items={[
        x("সক্রিয়", "Active"),
        x("রিজার্ভড", "Reserved"),
        x("বিক্রি হয়েছে", "Sold"),
        x("পর্যালোচনায়", "In review"),
        x("মেয়াদ শেষ", "Expired"),
      ]}
      active={tab}
      onChange={onChange}
      counts={counts}
    />
  );
}
