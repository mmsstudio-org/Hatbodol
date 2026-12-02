"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Banner, Btn, Icon, NativeSelect, Switch } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

interface Mod {
  key: string;
  name: [string, string];
  icon: string;
  core?: boolean;
  on: boolean;
  scope: string;
}

const INIT: Mod[] = [
  { key: "books", name: ["পুরনো বই", "Used Books"], icon: "BookOpen", core: true, on: true, scope: "all" },
  { key: "newbooks", name: ["নতুন বই", "New Books"], icon: "BookPlus", on: false, scope: "selected" },
  { key: "mess", name: ["মেস সিট", "Mess Seats"], icon: "BedDouble", on: false, scope: "selected" },
  { key: "household", name: ["গৃহস্থালি সামগ্রী", "Household Items"], icon: "Armchair", on: false, scope: "selected" },
  { key: "giveaway", name: ["ফ্রি দিচ্ছি", "Giveaway"], icon: "Gift", on: false, scope: "selected" },
  { key: "swap", name: ["বই বিনিময়", "Book Swap"], icon: "ArrowLeftRight", on: false, scope: "selected" },
];

export default function AdminModules() {
  const x = useT2();
  const [mods, setMods] = useState(INIT);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const setOn = (key: string, on: boolean) => {
    setMods((prev) => prev.map((m) => (m.key === key ? { ...m, on } : m)));
    const m = mods.find((x) => x.key === key);
    if (m) {
      setToast(
        on
          ? x(`${m.name[0]} চালু হয়েছে`, `${m.name[1]} enabled`)
          : x(`${m.name[0]} বন্ধ হয়েছে`, `${m.name[1]} disabled`),
      );
    }
  };

  return (
    <div>
      <AdminTitle
        title={x("মডিউল ফ্ল্যাগ", "Module Flags")}
        sub={x(
          "মডিউল চালু করলে ব্যবহারকারীদের কাছে দেখা যাবে",
          "Enabled modules become visible to users",
        )}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {mods.map((m) => (
          <Card key={m.key} className="grid gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-surface2 grid place-items-center">
                <Icon n={m.icon} />
              </span>
              <div className="flex-1">
                <b>{x(m.name[0], m.name[1])}</b>
                <div className="text-[12px] text-muted">
                  {m.core
                    ? x("মূল · লক করা চালু", "Core · locked ON")
                    : m.on
                      ? x("চালু", "Enabled")
                      : x("ডিফল্টে বন্ধ", "Disabled by default")}
                </div>
              </div>
              {m.core ? (
                <Icon n="Lock" c="text-muted" />
              ) : (
                <Switch on={m.on} onChange={(v) => setOn(m.key, v)} />
              )}
            </div>

            <NativeSelect
              value={m.scope}
              onChange={(v) => {
                setMods((prev) =>
                  prev.map((r) => (r.key === m.key ? { ...r, scope: v } : r)),
                );
                setToast(x("এলাকার পরিধি আপডেট হয়েছে", "Area scope updated"));
              }}
              options={[
                { value: "all", label: x("সব এলাকা", "All areas") },
                {
                  value: "selected",
                  label: x("নির্বাচিত: কাচিঝুলি, বাউ ক্যাম্পাস", "Selected: Kachijhuli, BAU Campus"),
                },
              ]}
            />

            <div className="text-[12px] text-muted">
              {m.core
                ? x("লঞ্চ মডিউল", "Launch module")
                : x(
                    "সক্রিয় ব্যবহারকারী ১,৫০০ হলে চালু করুন",
                    "Enable when active users reach 1,500",
                  )}
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-4">
        <Banner t="info" icon="Info">
          {x(
            "মডিউল চালু করলে ব্যবহারকারীর সেটিংস > মডিউল এবং হোম নেভিগেশনে দেখা যাবে।",
            "Turning a module on shows it in user Settings > Modules and Home navigation.",
          )}
        </Banner>
      </div>

      <div className="mt-4 flex gap-2">
        <Btn
          v="secondary"
          icon="RotateCcw"
          onClick={() => {
            setMods(INIT);
            setToast(x("ডিফল্টে ফেরানো হয়েছে", "Reset to defaults"));
          }}
        >
          {x("ডিফল্টে ফেরান", "Reset")}
        </Btn>
        <Btn onClick={() => setToast(x("সংরক্ষিত", "Saved"))}>
          {x("সংরক্ষণ", "Save")}
        </Btn>
      </div>

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}