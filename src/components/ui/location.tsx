// HatBadal — cascading location picker, driven by the database.
// Division > District > Upazila > Area, fetched from
// /api/addresses. Only effectively-enabled nodes are returned, so a
// parent that is OFF hides its whole subtree everywhere, including
// here. No hard-coded areas: the dataset in
// prisma/seed-data/bangladeshLocationsData.ts is the source of truth.
//
// Fresh-database rule: the seed creates every node INACTIVE, so on a
// new database this picker legitimately gets zero divisions. Every
// state must resolve: loading shows a shimmer, an empty level shows
// a disabled select with placeholder text plus a clear message, and
// a failed fetch shows a retry button. A child level whose parent
// is not selected yet is a calm disabled placeholder, never a
// skeleton (the old code skeletoned forever there, because the
// parent could never be selected when the division list was empty).

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang, useT2, num } from "@/lib/i18n";
import { Btn } from "./button";
import { Field, NativeSelect } from "./form";
import { SkeletonBlock } from "./skeleton";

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
  // A failed request is an error state with retry, not an empty list.
  if (!res.ok) throw new Error(`addresses ${res.status}`);
  return (await res.json()) as AddressOption[];
}

export function CascadeLocation({
  onAreaChange,
  autoSelect = true,
  initialPath,
}: {
  /** Called with the selected area slug, or "" when no area is selected. */
  onAreaChange?: (areaSlug: string) => void;
  /**
   * When true (post and onboarding flows) each level preselects its
   * first option, preferring the first division. When false
   * (profile settings) nothing is auto-selected, so opening the
   * picker can never silently overwrite a saved area: every level
   * starts on its placeholder until the user chooses, or on the
   * saved node when initialPath is given.
   */
  autoSelect?: boolean;
  /**
   * Saved node ids from division down to area, used once on mount
   * to preselect the current area. Ignored as soon as the user
   * changes any level by hand.
   */
  initialPath?: string[];
} = {}) {
  // Read once on mount: the caller renders the picker only after
  // the saved area is known, and later prop changes must not yank
  // the selection away from the user.
  const initialRef = useRef(initialPath);
  const touchedRef = useRef(false);
  // The caller may pass an inline arrow (onboarding does), which is a
  // new function on every parent render. Keeping it in a ref means
  // the fetch effects below never re-run just because the parent
  // re-rendered; before this, selecting an area re-rendered the
  // parent, the area effect re-ran, and it reset the selection back
  // to the first area.
  const onAreaChangeRef = useRef(onAreaChange);
  useEffect(() => {
    onAreaChangeRef.current = onAreaChange;
  }, [onAreaChange]);
  const emitAreaChange = useCallback((slug: string) => {
    onAreaChangeRef.current?.(slug);
  }, []);
  const initialFor = useCallback(
    (level: number, rows: AddressOption[]) => {
      if (touchedRef.current) return undefined;
      const id = initialRef.current?.[level];
      return id && rows.some((r) => r.id === id) ? id : undefined;
    },
    [],
  );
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
  const [loadedFor, setLoadedFor] = useState(["", "", "", ""]);
  const [errors, setErrors] = useState([false, false, false, false]);
  const [reloadKey, setReloadKey] = useState(0);

  const label = useCallback(
    (n: AddressOption) => (lang === "bn" ? n.nameBn : n.nameEn),
    [lang],
  );

  const markLoaded = useCallback((level: number, parentId: string) => {
    setLoadedFor((prev) => prev.map((v, i) => (i === level ? parentId : v)));
  }, []);

  const markError = useCallback((level: number, failed: boolean) => {
    setErrors((prev) => prev.map((v, i) => (i === level ? failed : v)));
  }, []);

  // Divisions on mount (and on retry); prefer the first division when auto-selecting. A saved initialPath wins over both.
  // Inline cancelled-guard subscription pattern: setState only inside
  // promise callbacks, never synchronously in an effect body.
  useEffect(() => {
    let cancelled = false;
    fetchChildren(null)
      .then((rows) => {
        if (cancelled) return;
        setDivisions(rows);
        const preferred =
          initialFor(0, rows) ??
          (autoSelect
            ? rows[0]?.id
            : undefined);
        if (preferred) setDivision(preferred);
        markError(0, false);
        markLoaded(0, "");
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDivisions([]);
        markError(0, true);
        markLoaded(0, "");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey, markError, markLoaded, autoSelect, initialFor]);

  useEffect(() => {
    if (!division) return;
    let cancelled = false;
    fetchChildren(division)
      .then((rows) => {
        if (cancelled) return;
        setDistricts(rows);
        setDistrict(
          initialFor(1, rows) ?? (autoSelect && rows[0] ? rows[0].id : ""),
        );
        markError(1, false);
        markLoaded(1, division);
      })
      .catch(() => {
        if (cancelled) return;
        setDistricts([]);
        setDistrict("");
        markError(1, true);
        markLoaded(1, division);
      });
    return () => {
      cancelled = true;
    };
  }, [division, reloadKey, markError, markLoaded, autoSelect, initialFor]);

  useEffect(() => {
    if (!district) return;
    let cancelled = false;
    fetchChildren(district)
      .then((rows) => {
        if (cancelled) return;
        setUpazilas(rows);
        setUpazila(
          initialFor(2, rows) ?? (autoSelect && rows[0] ? rows[0].id : ""),
        );
        markError(2, false);
        markLoaded(2, district);
      })
      .catch(() => {
        if (cancelled) return;
        setUpazilas([]);
        setUpazila("");
        markError(2, true);
        markLoaded(2, district);
      });
    return () => {
      cancelled = true;
    };
  }, [district, reloadKey, markError, markLoaded, autoSelect, initialFor]);

  useEffect(() => {
    if (!upazila) return;
    let cancelled = false;
    fetchChildren(upazila)
      .then((rows) => {
        if (cancelled) return;
        setAreas(rows);
        const selectedId =
          initialFor(3, rows) ?? (autoSelect && rows[0] ? rows[0].id : "");
        setArea(selectedId);
        emitAreaChange(rows.find((r) => r.id === selectedId)?.slug ?? "");
        markError(3, false);
        markLoaded(3, upazila);
      })
      .catch(() => {
        if (cancelled) return;
        setAreas([]);
        setArea("");
        emitAreaChange("");
        markError(3, true);
        markLoaded(3, upazila);
      });
    return () => {
      cancelled = true;
    };
  }, [upazila, reloadKey, markError, markLoaded, emitAreaChange, autoSelect, initialFor]);

  // Changing a parent clears everything below it at once, so a stale
  // area slug can never be submitted for the new branch.
  const clearErrorsFrom = (level: number) =>
    setErrors((prev) => prev.map((v, i) => (i >= level ? false : v)));

  const handleDivision = (v: string) => {
    touchedRef.current = true;
    clearErrorsFrom(1);
    setDivision(v);
    setDistrict("");
    setUpazila("");
    setArea("");
    setDistricts([]);
    setUpazilas([]);
    setAreas([]);
    emitAreaChange("");
  };
  const handleDistrict = (v: string) => {
    touchedRef.current = true;
    clearErrorsFrom(2);
    setDistrict(v);
    setUpazila("");
    setArea("");
    setUpazilas([]);
    setAreas([]);
    emitAreaChange("");
  };
  const handleUpazila = (v: string) => {
    touchedRef.current = true;
    clearErrorsFrom(3);
    setUpazila(v);
    setArea("");
    setAreas([]);
    emitAreaChange("");
  };
  const handleArea = (v: string) => {
    touchedRef.current = true;
    setArea(v);
    const selected = areas.find((a) => a.id === v);
    emitAreaChange(selected ? selected.slug : "");
  };

  const retry = () => {
    touchedRef.current = false;
    setErrors([false, false, false, false]);
    setLoadedFor(["", "", "", ""]);
    setDivisions([]);
    setDistricts([]);
    setUpazilas([]);
    setAreas([]);
    setDivision("");
    setDistrict("");
    setUpazila("");
    setArea("");
    emitAreaChange("");
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const options = (rows: AddressOption[]) =>
    rows.map((r) => ({ value: r.id, label: label(r) }));

  const levelNames: [string, string][] = [
    ["বিভাগ", "Division"],
    ["জেলা", "District"],
    ["উপজেলা", "Upazila"],
    ["এলাকা", "Area"],
  ];
  const parents = ["", division, district, upazila];
  const rowData = [
    { value: division, opts: options(divisions), onChange: handleDivision },
    { value: district, opts: options(districts), onChange: handleDistrict },
    { value: upazila, opts: options(upazilas), onChange: handleUpazila },
    { value: area, opts: options(areas), onChange: handleArea },
  ];

  // The onChange handlers only touch touchedRef when the user picks
  // a level, never during this render.
  // eslint-disable-next-line react-hooks/refs
  const rows = rowData.map((row, level) => {
    const [nameBn, nameEn] = levelNames[level];
    const parent = parents[level];
    const loaded =
      level === 0 ? !loading : parent !== "" && loadedFor[level] === parent;
    // Skeleton only while this level is actually fetching. No parent
    // selected means calm disabled placeholder, not loading.
    const isPending =
      !errors[level] &&
      (level === 0 ? loading : parent !== "" && loadedFor[level] !== parent);
    const isEmpty = loaded && !errors[level] && row.opts.length === 0;
    const placeholder = errors[level]
      ? x("লোড করা যায়নি", "Could not load")
      : level > 0 && parent === ""
        ? x(
            `আগে ${levelNames[level - 1][0]} বেছে নিন`,
            `Choose ${levelNames[level - 1][1].toLowerCase()} first`,
          )
        : isEmpty
          ? x(`এখনো কোনো ${nameBn} চালু নেই`, `No ${nameEn.toLowerCase()} is active yet`)
          : x(`${nameBn} বেছে নিন`, `Choose ${nameEn.toLowerCase()}`);
    return {
      rowLabel: `${num(level + 1, lang)}. ${x(nameBn, nameEn)}`,
      ...row,
      isPending,
      isEmpty,
      placeholder,
      disabled: row.opts.length === 0,
    };
  });

  const anyError = errors.some(Boolean);
  // First empty level that had a parent to load from (level 0 counts:
  // zero divisions is the fresh-database case).
  const emptyLevel = rows.findIndex(
    (r, level) => r.isEmpty && (level === 0 || parents[level] !== ""),
  );

  return (
    <div className="grid gap-3">
      {rows.map((row) => (
        <Field key={row.rowLabel} label={row.rowLabel}>
          {row.isPending ? (
            <div aria-busy="true" aria-label={row.rowLabel}>
              <SkeletonBlock className="h-11 w-full rounded-lg" />
            </div>
          ) : (
            <NativeSelect
              value={row.value}
              onChange={row.onChange}
              options={row.opts}
              ariaLabel={row.rowLabel}
              placeholder={row.placeholder}
              disabled={row.disabled}
            />
          )}
        </Field>
      ))}
      {anyError && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-[13px] text-bad">
            {x(
              "এলাকার তালিকা লোড করা যায়নি।",
              "Could not load the area list.",
            )}
          </p>
          <Btn v="secondary" size="sm" onClick={retry}>
            {x("আবার চেষ্টা করুন", "Try again")}
          </Btn>
        </div>
      )}
      {!anyError && emptyLevel === 0 && (
        <p className="text-[13px] text-muted">
          {x(
            "এখনো কোনো এলাকা চালু করা হয়নি। অ্যাডমিন এলাকা চালু করলে এখানে দেখাবে।",
            "No areas are active yet. They will appear here once an admin enables them.",
          )}
        </p>
      )}
      {!anyError && emptyLevel > 0 && (
        <p className="text-[13px] text-muted">
          {emptyLevel === 3
            ? x(
                "এই উপজেলায় এখনো কোনো এলাকা চালু করা হয়নি। অ্যাডমিন এলাকা চালু করলে এখানে দেখাবে।",
                "No areas are active for this upazila yet. They will appear here once an admin enables them.",
              )
            : x(
                "এই ধাপে এখনো কিছু চালু করা হয়নি। অ্যাডমিন চালু করলে এখানে দেখাবে।",
                "Nothing is active at this step yet. It will appear here once an admin enables it.",
              )}
        </p>
      )}
    </div>
  );
}
