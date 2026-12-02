"use client";

import { useT2 } from "@/lib/i18n";
import { Card } from "@/app/admin/_components/AdminUI";

export interface LimitRow {
  key: string;
  label: [string, string];
  a: number;
  b: number;
}

export default function LimitsTable({
  rows,
  onUpdate,
}: {
  rows: LimitRow[];
  onUpdate: (key: string, field: "a" | "b", value: number) => void;
}) {
  const x = useT2();

  return (
    <Card className="p-0 overflow-hidden hidden md:block">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="bg-surface2 text-left text-[12px] uppercase tracking-wide text-muted">
            <th className="px-4 h-10 font-semibold">{x("সীমা", "Limit")}</th>
            <th className="px-4 h-10 font-semibold">
              {x("নতুন ব্যবহারকারী", "New user")}
            </th>
            <th className="px-4 h-10 font-semibold">
              {x("বিশ্বস্ত ব্যবহারকারী", "Trusted user")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-line">
              <td className="px-4 h-14">{x(r.label[0], r.label[1])}</td>
              <td className="px-4 h-14">
                <input
                  type="number"
                  value={r.a}
                  onChange={(e) => onUpdate(r.key, "a", Number(e.target.value))}
                  className="w-24 h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent"
                />
              </td>
              <td className="px-4 h-14">
                <input
                  type="number"
                  value={r.b}
                  onChange={(e) => onUpdate(r.key, "b", Number(e.target.value))}
                  className="w-24 h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
