"use client";

import type { ReactNode } from "react";
import { Cond, Icon, type Listing } from "@/components/ui";
import { useT2, type Bi } from "@/lib/i18n";

export default function ListingSpecs({ d }: { d: Listing }) {
  const x = useT2();
  const bi = (b: Bi) => x(b[0], b[1]);

  const specs: [string, ReactNode][] = [
    [x("শ্রেণি / পরীক্ষা", "Class / Exam"), x(d.cat[0], d.cat[1])],
    [x("সংস্করণ", "Edition"), x(d.edition[0], d.edition[1])],
    [x("অবস্থা", "Condition"), <Cond key="c" k={d.c} />],
    [
      x("এলাকা", "Area"),
      <span key="a" className="inline-flex items-center gap-1">
        <Icon n="MapPin" s={14} />
        {bi(d.area)}
      </span>,
    ],
    [x("পোস্ট", "Posted"), bi(d.ago)],
  ];

  return (
    <div className="bg-surface border border-line rounded-lg p-4">
      {specs.map(([l, v], i) => (
        <div
          key={i}
          className="flex justify-between py-2 border-b border-dashed border-line text-[14px] last:border-0"
        >
          <span className="text-muted">{l}</span>
          <span className="font-medium text-right">{v}</span>
        </div>
      ))}
    </div>
  );
}
