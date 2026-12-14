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
import { Btn, Icon, SkeletonForm, SkeletonTable } from "@/components/ui";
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
  const [page] = useState(1);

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
        <div className="grid gap-4">
          <SkeletonTable rows={5} columns={4} label={x("সীমা লোড হচ্ছে", "Loading limits")} />
          <SkeletonForm fields={2} label={x("বিশ্বস্ত ব্যবহারকারীর নিয়ম লোড হচ্ছে", "Loading trusted user rule")} />
        </div>
      ) : (
        <>
          <LimitsTable rows={pagedRows} onUpdate={update} />
          <LimitsMobileCards rows={pagedRows} onUpdate={update} />

          <Card className="mt-4 grid gap-3">
            <div className="flex items-center gap-2">
              <Icon n="Award" c="text-accent" />
              <b className="text-[15px]">{x("বিশ্বস্ত ব্যবহারকারীর নিয়ম", "Trusted user rule")}</b>
            </div>
            <label className="flex flex-wrap items-center gap-2 text-[14px]">
              <span>{x("একজন ব্যবহারকারী বিশ্বস্ত হবেন", "A user becomes trusted after")}</span>
              <input
                type="number"
                min={0}
                value={promo}
                onChange={(e) => {
                  setPromo(e.target.value);
                  setDirty(true);
                }}
                className="w-20 h-10 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent"
              />
              <span>{x("টি নিশ্চিত লেনদেন সম্পন্ন হলে।", "confirmed deals.")}</span>
            </label>
            <p className="text-[12.5px] text-muted">
              {x("এই সংখ্যাটি উপরের বিশ্বস্ত ব্যবহারকারীর সীমা কখন প্রযোজ্য হবে তা ঠিক করে।", "This decides when the trusted-user limits above start applying.")}
            </p>
          </Card>
        </>
      )}

      {!loading && (
        <div className="sticky bottom-4 mt-4 flex items-center gap-3 bg-ink text-bg rounded-lg px-4 min-h-12 py-2">
          <Icon n={dirty ? "CircleAlert" : "CircleCheck"} s={18} />
          <span className="flex-1 text-[14px]">
            {dirty
              ? x("অসংরক্ষিত পরিবর্তন আছে। সংরক্ষণ বোতাম চাপুন।", "Unsaved changes. Press Save to apply them.")
              : x("সব পরিবর্তন সংরক্ষিত আছে।", "All changes are saved.")}
          </span>
          {dirty && (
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
          )}
          <Btn size="sm" st={saving || !dirty ? "disabled" : "default"} onClick={save}>
            {saving ? x("সংরক্ষণ হচ্ছে…", "Saving…") : x("সংরক্ষণ", "Save")}
          </Btn>
        </div>
      )}

      
    </div>
  );
}
