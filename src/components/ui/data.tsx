"use client";

import type { ReactNode } from "react";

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

