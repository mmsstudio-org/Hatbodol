// HatBadal — one module flag card. Locked modules (books) show a
// lock instead of a switch. Scope is ALL_AREAS or SELECTED_AREAS;
// which areas are selected is picked with the area picker below
// (ModuleAreaPicker) when the scope is SELECTED_AREAS.

"use client";

import { useT2 } from "@/lib/i18n";
import { Icon, NativeSelect } from "@/components/ui";
import { AdminSwitch, Card } from "@/app/admin/_components/AdminUI";
import ModuleAreaPicker from "./ModuleAreaPicker";

export interface Mod {
  key: string;
  name: [string, string];
  icon: string;
  core?: boolean;
  on: boolean;
  scope: string;
  areaCount: number;
}

export default function ModuleCard({
  mod,
  onToggle,
  onScope,
}: {
  mod: Mod;
  onToggle: (key: string, on: boolean) => void;
  onScope: (key: string, scope: string) => void;
}) {
  const x = useT2();

  return (
    <Card className="grid gap-3">
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-lg bg-surface2 grid place-items-center">
          <Icon n={mod.icon} />
        </span>
        <div className="flex-1">
          <b>{x(mod.name[0], mod.name[1])}</b>
          <div className="flex items-center gap-1.5 text-[12px] text-muted">
            <span
              aria-hidden
              className={`h-2 w-2 rounded-full ${mod.on || mod.core ? "bg-accent" : "bg-muted/60"}`}
            />
            {mod.core
              ? x("চালু · মূল মডিউল, লক করা", "Enabled · core module, locked")
              : mod.on
                ? x("চালু", "Enabled")
                : x("বন্ধ", "Disabled")}
          </div>
        </div>
        {mod.core ? (
          <span className="flex items-center" title={x("মূল মডিউল, বন্ধ করা যাবে না", "Core module, cannot be turned off")}>
            <AdminSwitch
              on
              disabled
              ariaLabel={x("মূল মডিউল, লক করা চালু", "Core module, locked on")}
            />
            <Icon n="Lock" s={15} c="-ml-2 text-muted" />
          </span>
        ) : (
          <AdminSwitch
            on={mod.on}
            onChange={(v) => onToggle(mod.key, v)}
            ariaLabel={x(mod.name[0], mod.name[1])}
          />
        )}
      </div>

      <NativeSelect
        value={mod.scope}
        onChange={(v) => onScope(mod.key, v)}
        options={[
          { value: "ALL_AREAS", label: x("সব এলাকা", "All areas") },
          { value: "SELECTED_AREAS", label: x("নির্বাচিত এলাকা", "Selected areas") },
        ]}
      />

      {!mod.core && mod.scope === "SELECTED_AREAS" && (
        <ModuleAreaPicker moduleKey={mod.key} />
      )}

      <div className="text-[12px] text-muted">
        {mod.core
          ? x("লঞ্চ মডিউল", "Launch module")
          : mod.scope === "SELECTED_AREAS"
            ? x(
                "নির্বাচিত এলাকায় চালু হবে। নিচে এলাকা বাছাই করুন।",
                "Enabled in selected areas. Pick the areas below.",
              )
            : x(
                "সক্রিয় ব্যবহারকারী ১,৫০০ হলে চালু করুন",
                "Enable when active users reach 1,500",
              )}
      </div>
    </Card>
  );
}
