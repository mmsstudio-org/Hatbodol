"use client";

import { useT2 } from "@/lib/i18n";
import { Btn } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export default function PublicMeter({
  cost,
  collected,
  pct,
  onCostChange,
  onPublish,
}: {
  cost: string;
  collected: string;
  pct: number;
  onCostChange: (value: string) => void;
  onPublish: () => void;
}) {
  const x = useT2();

  return (
    <Card className="grid gap-3 content-start">
      <b>{x("পাবলিক মিটার", "Public meter")}</b>
      <label className="grid gap-1">
        <span className="text-[13px] font-medium">
          {x("মাসিক খরচ (৳)", "Monthly cost (৳)")}
        </span>
        <input
          value={cost}
          onChange={(e) => onCostChange(e.target.value)}
          inputMode="numeric"
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </label>
      <label className="grid gap-1">
        <span className="text-[13px] font-medium">
          {x("সংগৃহীত (৳)", "Collected (৳)")}
        </span>
        <input
          value={collected}
          readOnly
          aria-readonly
          title={x("এই মাসের যাচাইকৃত অনুদানের মোট", "Verified donations total this month")}
          inputMode="numeric"
          className="w-full h-11 px-3 rounded-lg bg-surface2 border border-line outline-none text-[15px] text-muted"
        />
      </label>
      <div className="h-3 bg-line rounded-full overflow-hidden">
        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[12px] text-muted">
        {pct}% {x("সংগৃহীত", "raised")}
      </div>
      <Btn onClick={onPublish}>
        {x("প্রকাশ করুন", "Publish")}
      </Btn>
    </Card>
  );
}
