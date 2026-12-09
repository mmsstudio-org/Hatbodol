// HatBodol — limit config, wired to the real database.
// GET /api/admin/limits loads the LimitConfig rows; Save writes
// them back with the trusted threshold. The threshold also drives
// getUserLimit in src/lib/limits.ts.

"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon, Toast } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import LimitsMobileCards from "./LimitsMobileCards";
import LimitsTable, { type LimitRow } from "./LimitsTable";

export default function AdminLimits() {
  const x = useT2();
  const [rows, setRows] = useState<LimitRow[]>([]);
  const [promo, setPromo] = useState("2");
  const [savedRows, setSavedRows] = useState<LimitRow[]>([]);
  const [savedPromo, setSavedPromo] = useState("2");
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/limits")
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as {
          rows: { key: string; labelBn: string; labelEn: string; newUserValue: number; trustedUserValue: number }[];
          trustedDeals: number;
        };
        const mapped: LimitRow[] = data.rows.map((r) => ({
          key: r.key,
          label: [r.labelBn, r.labelEn],
          a: r.newUserValue,
          b: r.trustedUserValue,
        }));
        setRows(mapped);
        setSavedRows(mapped);
        setPromo(String(data.trustedDeals));
        setSavedPromo(String(data.trustedDeals));
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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

  const save = () => {
    const trustedDeals = Number(promo);
    if (!Number.isInteger(trustedDeals) || trustedDeals < 0) {
      setToast(x("সঠিক সংখ্যা দিন।", "Enter a valid number."));
      return;
    }
    setSaving(true);
    fetch("/api/admin/limits", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rows: rows.map((r) => ({
          key: r.key,
          newUserValue: r.a,
          trustedUserValue: r.b,
        })),
        trustedDeals,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("save failed");
        setSavedRows(rows);
        setSavedPromo(promo);
        setDirty(false);
        setToast(x("সংরক্ষিত", "Saved"));
      })
      .catch(() => setToast(x("সংরক্ষণ হয়নি। আবার চেষ্টা করুন।", "Could not save. Try again.")))
      .finally(() => setSaving(false));
  };

  return (
    <div>
      <AdminTitle
        title={x("সীমা নির্ধারণ", "Limit Config")}
        sub={x("নতুন ও বিশ্বস্ত ব্যবহারকারীর সীমা", "Limits for new and trusted users")}
      />

      {loading ? (
        <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>
      ) : (
        <>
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
        </>
      )}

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
              setRows(savedRows);
              setPromo(savedPromo);
              setDirty(false);
            }}
          >
            <span className="text-bg">{x("বাতিল", "Discard")}</span>
          </Btn>
          <Btn size="sm" st={saving ? "disabled" : "default"} onClick={save}>
            {saving ? x("সংরক্ষণ হচ্ছে…", "Saving…") : x("সংরক্ষণ", "Save")}
          </Btn>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
          <Toast>{toast}</Toast>
        </div>
      )}
    </div>
  );
}
