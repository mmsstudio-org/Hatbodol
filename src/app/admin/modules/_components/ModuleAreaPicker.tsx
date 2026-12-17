// HatBadal — per-module area picker (Phase 3 deferred, Phase 4).
// Shown inside a ModuleCard when the module's scope is
// SELECTED_AREAS. Loads the module's selected areas from
// GET /api/admin/modules/[key]/areas, lets the admin tick AREA
// nodes, and saves with POST. The list only loads when the admin
// opens the picker, so the Modules page stays light.

"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import { Btn, Icon, SkeletonModalList } from "@/components/ui";
import { AdminSwitch } from "@/app/admin/_components/AdminUI";

interface AreaOpt {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
}

export default function ModuleAreaPicker({ moduleKey }: { moduleKey: string }) {
  const x = useT2();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  // Only loads when the admin opens the picker, so the Modules
  // page stays light.
  const { data, isSuccess: loaded, isPending: areasLoading, isError: areasError } = useQuery({
    queryKey: ["admin", "modules", moduleKey, "areas"],
    queryFn: () =>
      apiGet<{ areas: AreaOpt[]; selectedAreaIds: string[] }>(
        `/api/admin/modules/${moduleKey}/areas`,
      ),
    enabled: open,
  });
  const areas = data?.areas ?? [];
  // Prefill the ticked areas once when the list loads.
  const areasPrefilled = useRef(false);
  useEffect(() => {
    if (data && !areasPrefilled.current) {
      areasPrefilled.current = true;
      setSelected(data.selectedAreaIds);
    }
  }, [data]);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2200);
    return () => clearTimeout(t);
  }, [saved]);

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
    );
  };

  const saveMutation = useMutation({
    mutationFn: (areaIds: string[]) =>
      apiSend(`/api/admin/modules/${moduleKey}/areas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaIds }),
      }),
    onSuccess: () => {
      setSaved(true);
    },
  });
  const saving = saveMutation.isPending;

  const save = () => {
    saveMutation.mutate(selected);
  };

  return (
    <div className="grid gap-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent cursor-pointer"
      >
        <Icon n={open ? "ChevronUp" : "ChevronDown"} s={15} />
        {open
          ? x("এলাকা বাছাই বন্ধ করুন", "Close area picker")
          : x("কোন এলাকায় চালু হবে বাছাই করুন", "Pick which areas it runs in")}
        {loaded && selected.length > 0 ? ` (${num(selected.length, lang)})` : ""}
      </button>
      {open && (
        <div className="grid gap-2">
          {areasLoading ? (
            <SkeletonModalList rows={4} label={x("এলাকা লোড হচ্ছে", "Loading areas")} />
          ) : areasError ? (
            <p className="text-[13px] text-bad">
              {x("এলাকার তালিকা লোড করা যায়নি।", "Could not load the area list.")}
            </p>
          ) : areas.length === 0 ? (
            <p className="text-[13px] text-muted">
              {x("কোনো এলাকা চালু নেই।", "No areas are enabled yet.")}
            </p>
          ) : (
            <div className="grid gap-1 max-h-44 overflow-y-auto pr-1">
              {areas.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-3 text-[14px] py-0.5"
                >
                  <AdminSwitch
                    on={selected.includes(a.id)}
                    onChange={() => toggle(a.id)}
                    ariaLabel={x(a.nameBn, a.nameEn)}
                  />
                  <span>{x(a.nameBn, a.nameEn)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2">
            <Btn size="sm" st={saving ? "disabled" : "default"} onClick={save}>
              {saving ? x("সংরক্ষণ হচ্ছে", "Saving") : x("এলাকা সংরক্ষণ করুন", "Save areas")}
            </Btn>
            {saved && (
              <span className="text-[13px] text-accent">
                {x("সংরক্ষিত হয়েছে", "Saved")}
              </span>
            )}
          </div>
          <p className="text-[12px] text-muted">
            {x(
              "কোনো এলাকা না বাছলে এই মডিউল কোথাও দেখা যাবে না।",
              "With no areas picked, this module shows nowhere.",
            )}
          </p>
        </div>
      )}
    </div>
  );
}
