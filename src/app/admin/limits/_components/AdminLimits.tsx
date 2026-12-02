"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import LimitsMobileCards from "./LimitsMobileCards";
import LimitsTable, { type LimitRow } from "./LimitsTable";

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

      <LimitsTable rows={rows} onUpdate={update} />

      <LimitsMobileCards rows={rows} onUpdate={update} />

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
