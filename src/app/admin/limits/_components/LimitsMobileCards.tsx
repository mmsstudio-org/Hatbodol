"use client";

import { useT2 } from "@/lib/i18n";
import { Card } from "@/app/admin/_components/AdminUI";
import type { LimitRow } from "./LimitsTable";

export default function LimitsMobileCards({
  rows,
  onUpdate,
}: {
  rows: LimitRow[];
  onUpdate: (key: string, field: "a" | "b", value: number) => void;
}) {
  const x = useT2();

  return (
    <div className="md:hidden grid gap-3">
      {rows.map((r) => (
        <Card key={r.key} className="grid gap-2">
          <b className="text-[14px]">{x(r.label[0], r.label[1])}</b>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 text-[12px] text-muted">
              {x("নতুন", "New")}
              <input
                type="number"
                value={r.a}
                onChange={(e) => onUpdate(r.key, "a", Number(e.target.value))}
                className="h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent text-ink"
              />
            </label>
            <label className="grid gap-1 text-[12px] text-muted">
              {x("বিশ্বস্ত", "Trusted")}
              <input
                type="number"
                value={r.b}
                onChange={(e) => onUpdate(r.key, "b", Number(e.target.value))}
                className="h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent text-ink"
              />
            </label>
          </div>
        </Card>
      ))}
    </div>
  );
}
