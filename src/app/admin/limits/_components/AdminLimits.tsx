// HatBodol — limit config, wired to the real database.
// GET /api/admin/limits loads the LimitConfig rows; Save writes
// them back with the trusted threshold. The threshold also drives
// getUserLimit in src/lib/limits.ts.

"use client";

import { toast } from "react-toastify";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon, Pagination } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import LimitsMobileCards from "./LimitsMobileCards";
import LimitsTable, { type LimitRow } from "./LimitsTable";

// Only 5 fixed rows, so the API has no paging; the shared
// Pagination still wires the list the same way as every other
// admin list (client-side slice, 5 per page).
const PER_PAGE = 5;

export default function AdminLimits() {
  const x = useT2();
  const [rows, setRows] = useState<LimitRow[]>([]);
  const [promo, setPromo] = useState("2");
  const [savedRows, setSavedRows] = useState<LimitRow[]>([]);
  const [savedPromo, setSavedPromo] = useState("2");
  const [dirty, setDirty] = useState(false);
  const [page, setPage] = useState(1);

  const { data, isPending: loading } = useQuery({
    queryKey: ["admin", "limits"],
    queryFn: () =>
      apiGet<{
        rows: { key: string; labelBn: string; labelEn: string; newUserValue: number; trustedUserValue: number }[];
        trustedDeals: number;
      }>("/api/admin/limits"),
  });
  // Prefill the editable rows once from the loaded config.
  const limitsLoaded = useRef(false);
  useEffect(() => {
    if (data && !limitsLoaded.current) {
      limitsLoaded.current = true;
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
    }
  }, [data]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = rows.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const update = (key: string, field: "a" | "b", value: number) => {
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, [field]: value } : r)),
    );
    setDirty(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: {
      rows: { key: string; newUserValue: number; trustedUserValue: number }[];
      trustedDeals: number;
    }) =>
      apiSend("/api/admin/limits", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      }),
    onSuccess: () => {
      setSavedRows(rows);
      setSavedPromo(promo);
      setDirty(false);
      toast.success(x("সংরক্ষিত", "Saved"));
    },
    onError: () => {
      toast.error(x("সংরক্ষণ হয়নি। আবার চেষ্টা করুন।", "Could not save. Try again."));
    },
  });
  const saving = saveMutation.isPending;

  const save = () => {
    const trustedDeals = Number(promo);
    if (!Number.isInteger(trustedDeals) || trustedDeals < 0) {
      toast.error(x("সঠিক সংখ্যা দিন।", "Enter a valid number."));
      return;
    }
    saveMutation.mutate({
      rows: rows.map((r) => ({
        key: r.key,
        newUserValue: r.a,
        trustedUserValue: r.b,
      })),
      trustedDeals,
    });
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
          <LimitsTable rows={pagedRows} onUpdate={update} />
          <LimitsMobileCards rows={pagedRows} onUpdate={update} />
          <div className="mt-4">
            <Pagination
              page={safePage}
              totalPages={totalPages}
              total={rows.length}
              perPage={PER_PAGE}
              onChange={setPage}
            />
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

      
    </div>
  );
}
