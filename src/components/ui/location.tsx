// HatBodol — cascading location picker, driven by the database.
// Division > District > Upazila > Area (post office), fetched from
// /api/addresses. Only effectively-enabled nodes are returned, so a
// parent that is OFF hides its whole subtree everywhere, including
// here. No hard-coded areas: the dataset in
// prisma/seed-data/bangladeshLocationsData.ts is the source of truth.

"use client";

import { useCallback, useEffect, useState } from "react";
import { useLang, useT2, num } from "@/lib/i18n";
import { Field, NativeSelect } from "./form";

interface AddressOption {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  level: string;
}

async function fetchChildren(parentId: string | null): Promise<AddressOption[]> {
  const url = parentId
    ? `/api/addresses?parentId=${encodeURIComponent(parentId)}`
    : "/api/addresses";
  const res = await fetch(url);
  if (!res.ok) return [];
  return (await res.json()) as AddressOption[];
}

export function CascadeLocation({
  onAreaChange,
}: {
  /** Called with the selected area slug whenever the area changes. */
  onAreaChange?: (areaSlug: string) => void;
} = {}) {
  const x = useT2();
  const lang = useLang();
  const [divisions, setDivisions] = useState<AddressOption[]>([]);
  const [districts, setDistricts] = useState<AddressOption[]>([]);
  const [upazilas, setUpazilas] = useState<AddressOption[]>([]);
  const [areas, setAreas] = useState<AddressOption[]>([]);
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [area, setArea] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const label = useCallback(
    (n: AddressOption) =>
      lang === "bn" ? n.nameBn : n.nameEn,
    [lang],
  );

  // Fetches one level and selects its first row. Defined outside the
  // effects so no setState call sits lexically inside an effect body.
  const loadLevel = useCallback(
    async (
      parentId: string | null,
      setRows: (rows: AddressOption[]) => void,
      setSelected: (id: string) => void,
      onFirst?: (row: AddressOption) => void,
    ) => {
      setRows([]);
      setSelected("");
      try {
        const rows = await fetchChildren(parentId);
        setRows(rows);
        if (rows[0]) {
          setSelected(rows[0].id);
          onFirst?.(rows[0]);
        }
      } catch {
        /* keep the previous level visible */
      }
    },
    [],
  );

  // Divisions on mount; prefer Mymensingh (the launch city).
  useEffect(() => {
    let cancelled = false;
    fetchChildren(null)
      .then((rows) => {
        if (cancelled) return;
        setDivisions(rows);
        const preferred = rows.find((r) => r.slug === "mymensingh") ?? rows[0];
        if (preferred) setDivision(preferred.id);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!division) return;
    void loadLevel(division, setDistricts, setDistrict);
  }, [division, loadLevel]);

  useEffect(() => {
    if (!district) return;
    void loadLevel(district, setUpazilas, setUpazila);
  }, [district, loadLevel]);

  useEffect(() => {
    if (!upazila) return;
    void loadLevel(upazila, setAreas, setArea, (row) =>
      onAreaChange?.(row.slug),
    );
  }, [upazila, loadLevel, onAreaChange]);

  const handleArea = (v: string) => {
    setArea(v);
    const selected = areas.find((a) => a.id === v);
    if (selected) onAreaChange?.(selected.slug);
  };

  const options = (rows: AddressOption[]) =>
    rows.map((r) => ({ value: r.id, label: label(r) }));

  const rows: [
    string,
    string,
    { value: string; label: string }[],
    (v: string) => void,
  ][] = [
    [`${num(1, lang)}. ${x("বিভাগ", "Division")}`, division, options(divisions), setDivision],
    [`${num(2, lang)}. ${x("জেলা", "District")}`, district, options(districts), setDistrict],
    [`${num(3, lang)}. ${x("উপজেলা", "Upazila")}`, upazila, options(upazilas), setUpazila],
    [`${num(4, lang)}. ${x("এলাকা", "Area")}`, area, options(areas), handleArea],
  ];

  // An upazila with no manual areas yet: the picker shows the
  // message instead of an empty select, and nothing is submitted.
  const areaEmpty = !loading && areas.length === 0 && upazila !== "";

  if (loadError) {
    return (
      <p className="text-[13px] text-bad">
        {x(
          "এলাকার তালিকা লোড করা যায়নি। পেজটি রিফ্রেশ করুন।",
          "Could not load the area list. Please refresh the page.",
        )}
      </p>
    );
  }

  return (
    <div className="grid gap-3">
      {rows.map(([rowLabel, value, opts, onChange]) => (
        <Field key={rowLabel} label={rowLabel}>
          <NativeSelect
            value={value}
            onChange={onChange}
            options={
              loading && opts.length === 0
                ? [{ value: "", label: x("লোড হচ্ছে…", "Loading…") }]
                : opts
            }
            ariaLabel={rowLabel}
          />
        </Field>
      ))}
      {areaEmpty && (
        <p className="text-[13px] text-muted">
          {x(
            "এই উপজেলায় এখনো কোনো এলাকা যোগ করা হয়নি। অ্যাডমিন এলাকা যোগ করলে এখানে দেখাবে।",
            "No areas have been added for this upazila yet. They will appear here once an admin adds them.",
          )}
        </p>
      )}
    </div>
  );
}
