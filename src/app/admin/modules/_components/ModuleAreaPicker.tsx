// HatBodol — per-module area picker (Phase 3 deferred, Phase 4).
// Shown inside a ModuleCard when the module's scope is
// SELECTED_AREAS. Loads the module's selected areas from
// GET /api/admin/modules/[key]/areas, lets the admin tick AREA
// nodes, and saves with POST. The list only loads when the admin
// opens the picker, so the Modules page stays light.

"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";

interface AreaOpt {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
}

export default function ModuleAreaPicker({ moduleKey }: { moduleKey: string }) {
  const x = useT2();
  const [open, setOpen] = useState(false);
  const [areas, setAreas] = useState<AreaOpt[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open || loaded) return;
    let cancelled = false;
    fetch(`/api/admin/modules/${moduleKey}/areas`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as { areas: AreaOpt[]; selectedAreaIds: string[] };
        setAreas(data.areas);
        setSelected(data.selectedAreaIds);
        setLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, loaded, moduleKey]);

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

  const save = () => {
    setSaving(true);
    fetch(`/api/admin/modules/${moduleKey}/areas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ areaIds: selected }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("save failed");
        setSaving(false);
        setSaved(true);
      })
      .catch(() => setSaving(false));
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
        {loaded && selected.length > 0 ? ` (${selected.length})` : ""}
      </button>
      {open && (
        <div className="grid gap-2">
          {areas.length === 0 ? (
            <p className="text-[13px] text-muted">
              {x("কোনো এলাকা চালু নেই।", "No areas are enabled yet.")}
            </p>
          ) : (
            <div className="grid gap-1 max-h-44 overflow-y-auto pr-1">
              {areas.map((a) => (
                <label
                  key={a.id}
                  className="flex items-center gap-2 text-[14px] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(a.id)}
                    onChange={() => toggle(a.id)}
                    className="w-4 h-4 accent-[#1F5A44]"
                  />
                  {x(a.nameBn, a.nameEn)}
                </label>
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
