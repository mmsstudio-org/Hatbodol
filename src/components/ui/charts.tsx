"use client";

import { Icon } from "@/components/icons";
import { cx, P } from "./base";

export const KPI = ({
  label,
  v,
  d,
  icon,
  warn,
}: {
  label: string;
  v: string | number;
  d?: string;
  icon: string;
  warn?: boolean;
}) => (
  <div className="bg-surface border border-line rounded-lg p-4">
    <div className="flex items-center justify-between text-muted text-[13px]">
      {label}
      <Icon n={icon} s={16} />
    </div>
    <div
      className={cx(
        "font-serif font-bold text-[26px] mt-1",
        warn && "text-warn",
      )}
    >
      <P v={v} />
    </div>
    {d && <div className="text-[12px] text-muted">{d}</div>}
  </div>
);

export function BarChart({ data }: { data: number[] }) {
  const mx = Math.max(...data);
  return (
    <div className="flex items-end gap-3 h-36 border-b border-line">
      {data.map((d, i) => (
        <div
          key={i}
          className="flex-1 flex flex-col items-center justify-end h-full gap-1"
        >
          <span className="text-[11px] text-muted">
            <P v={d} />
          </span>
          <div
            className="w-full bg-accent rounded-t-[4px]"
            style={{
              height: `${(d / mx) * 100}%`,
              opacity: i === data.length - 1 ? 1 : 0.6,
            }}
          />
        </div>
      ))}
    </div>
  );
}

export const BarLabels = ({ labels }: { labels: string[] }) => (
  <div className="flex gap-3 text-[11px] text-muted">
    {labels.map((l) => (
      <span key={l} className="flex-1 text-center">
        {l}
      </span>
    ))}
  </div>
);
