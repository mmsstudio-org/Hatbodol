"use client";

import { useT2 } from "@/lib/i18n";
import { Icon, NativeSelect, Switch } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export interface Mod {
  key: string;
  name: [string, string];
  icon: string;
  core?: boolean;
  on: boolean;
  scope: string;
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
          <div className="text-[12px] text-muted">
            {mod.core
              ? x("মূল · লক করা চালু", "Core · locked ON")
              : mod.on
                ? x("চালু", "Enabled")
                : x("ডিফল্টে বন্ধ", "Disabled by default")}
          </div>
        </div>
        {mod.core ? (
          <Icon n="Lock" c="text-muted" />
        ) : (
          <Switch on={mod.on} onChange={(v) => onToggle(mod.key, v)} />
        )}
      </div>

      <NativeSelect
        value={mod.scope}
        onChange={(v) => onScope(mod.key, v)}
        options={[
          { value: "all", label: x("সব এলাকা", "All areas") },
          {
            value: "selected",
            label: x("নির্বাচিত: কাচিঝুলি, বাউ ক্যাম্পাস", "Selected: Kachijhuli, BAU Campus"),
          },
        ]}
      />

      <div className="text-[12px] text-muted">
        {mod.core
          ? x("লঞ্চ মডিউল", "Launch module")
          : x(
              "সক্রিয় ব্যবহারকারী ১,৫০০ হলে চালু করুন",
              "Enable when active users reach 1,500",
            )}
      </div>
    </Card>
  );
}
