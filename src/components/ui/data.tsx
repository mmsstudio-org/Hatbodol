"use client";

import { useState, type ReactNode } from "react";
import { cx, P } from "./base";
import { IconBtn } from "./button";

export function DataTable({
  cols,
  rows,
}: {
  cols: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="border border-line rounded-lg overflow-x-auto bg-surface">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="bg-surface2 text-left text-[12px] uppercase tracking-wide text-muted">
            {cols.map((c) => (
              <th key={c} className="px-3 h-10 font-semibold whitespace-nowrap">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line hover:bg-surface2/60">
              {r.map((c, j) => (
                <td key={j} className="px-3 h-12 whitespace-nowrap">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Pagination = ({
  page = 2,
  total = 6,
}: {
  page?: number;
  total?: number;
}) => {
  const [current, setCurrent] = useState(page);
  return (
    <nav className="flex items-center gap-1">
      <IconBtn
        n="ChevronLeft"
        label="prev"
        st={current === 1 ? "disabled" : "default"}
      />
      {Array.from({ length: total }, (_, i) => i + 1).map((p) => (
        <button
          type="button"
          key={p}
          onClick={() => setCurrent(p)}
          className={cx(
            "w-9 h-9 rounded-[6px] text-[14px] cursor-pointer",
            p === current ? "bg-accent text-accent-c" : "hover:bg-surface2",
          )}
        >
          <P v={p} />
        </button>
      ))}
      <IconBtn
        n="ChevronRight"
        label="next"
        st={current === total ? "disabled" : "default"}
      />
    </nav>
  );
};
