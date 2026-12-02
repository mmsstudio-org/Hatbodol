"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

interface LimitRow {
  key: string;
  label: [string, string];
  a: number;
  b: number;
}

const ROWS: LimitRow[] = [
  { key: "active", label: ["সক্রিয় বিজ্ঞাপন", "Active listings"], a: 5, b: 15 },
  { key: "weekly", label: ["সাপ্তাহিক পোস্ট", "Weekly posts"], a: 5, b: 15 },
  { key: "daily", label: ["দৈনিক প্রস্তাব", "Daily proposals"], a: 5, b: 15 },
  { key: "proposals", label: ["সক্রিয় প্রস্তাব", "Active proposals"], a: 8, b: 20 },
  { key: "photos", label: ["প্রতি বিজ্ঞাপনে ছবি", "Photos per listing"], a: 4, b: 4 },
];

export default function AdminLimits() {
  const x = useT2();
  const [rows, setRows] = useState(ROWS);
  const [promo, setPromo] = useState("2");
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const update = (key: string, field: "a" | "b", value: number) => {
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, [field]: value } : r)),
    );
    setDirty(true);
  };

  return (
    <div>
      <AdminTitle
        title={x("সীমা নির্ধারণ", "Limit Config")}
        sub={x("নতুন ও বিশ্বস্ত ব্যবহারকারীর সীমা", "Limits for new and trusted users")}
      />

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
                    onChange={(e) => update(r.key, "a", Number(e.target.value))}
                    className="w-24 h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent"
                  />
                </td>
                <td className="px-4 h-14">
                  <input
                    type="number"
                    value={r.b}
                    onChange={(e) => update(r.key, "b", Number(e.target.value))}
                    className="w-24 h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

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
                  onChange={(e) => update(r.key, "a", Number(e.target.value))}
                  className="h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent text-ink"
                />
              </label>
              <label className="grid gap-1 text-[12px] text-muted">
                {x("বিশ্বস্ত", "Trusted")}
                <input
                  type="number"
                  value={r.b}
                  onChange={(e) => update(r.key, "b", Number(e.target.value))}
                  className="h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent text-ink"
                />
              </label>
            </div>
          </Card>
        ))}
      </div>

      <Card className="flex items-center gap-2 flex-wrap mt-4">
        <Icon n="Award" c="text-accent" />
        <span className="flex-1 text-[14px]">
          {x("পদোন্নতির নিয়ম: বিশ্বস্ত হয়", "Promotion rule: trusted after")}
        </span>
        <input
          type="number"
          value={promo}
          onChange={(e) => {
            setPromo(e.target.value);
            setDirty(true);
          }}
          className="w-20 h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent"
        />
        <span className="text-[14px]">{x("নিশ্চিত লেনদেনের পর", "confirmed deals")}</span>
      </Card>

      {dirty && (
        <div className="sticky bottom-4 mt-4 flex items-center gap-3 bg-ink text-bg rounded-lg px-4 h-12">
          <Icon n="CircleAlert" s={18} />
          <span className="flex-1 text-[14px]">
            {x("অসংরক্ষিত পরিবর্তন", "Unsaved changes")}
          </span>
          <Btn
            size="sm"
            v="ghost"
            onClick={() => {
              setRows(ROWS);
              setPromo("2");
              setDirty(false);
            }}
          >
            <span className="text-bg">{x("বাতিল", "Discard")}</span>
          </Btn>
          <Btn
            size="sm"
            onClick={() => {
              setDirty(false);
              setToast(x("সংরক্ষিত", "Saved"));
            }}
          >
            {x("সংরক্ষণ", "Save")}
          </Btn>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}