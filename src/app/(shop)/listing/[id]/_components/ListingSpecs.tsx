// HatBodol — listing specs, from the real listing row.

"use client";

import type { ReactNode } from "react";
import { Cond, Icon } from "@/components/ui";
import { useT2, useLang } from "@/lib/i18n";
import { relativeTime } from "@/lib/shop";

export default function ListingSpecs({
  categoryBn,
  categoryEn,
  edition,
  condition,
  location,
  createdAt,
}: {
  categoryBn: string;
  categoryEn: string;
  edition: string | null;
  condition: "NEW" | "GOOD" | "FAIR";
  /** Area, upazila, district in both languages. */
  location: [string, string];
  createdAt: string;
}) {
  const x = useT2();
  const lang = useLang();

  const specs: [string, ReactNode][] = [
    [x("শ্রেণি / পরীক্ষা", "Class / Exam"), x(categoryBn, categoryEn)],
    [x("সংস্করণ", "Edition"), edition ?? x("দেওয়া হয়নি", "Not given")],
    [
      x("অবস্থা", "Condition"),
      <Cond
        key="c"
        k={condition === "NEW" ? "new" : condition === "FAIR" ? "fair" : "good"}
      />,
    ],
    [
      x("এলাকা", "Location"),
      <span key="a" className="inline-flex items-center gap-1">
        <Icon n="MapPin" s={14} />
        {x(location[0], location[1])}
      </span>,
    ],
    [x("পোস্ট", "Posted"), relativeTime(createdAt, lang)],
  ];

  return (
    <div className="bg-surface border border-line rounded-lg p-4">
      {specs.map(([l, v], i) => (
        <div
          key={i}
          className="grid grid-cols-[7.5rem_1fr] gap-3 py-2 border-b border-dashed border-line text-[14px] last:border-0"
        >
          <span className="text-muted">{l}</span>
          <span className="font-medium text-left">{v}</span>
        </div>
      ))}
    </div>
  );
}
