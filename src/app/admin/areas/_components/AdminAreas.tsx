"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Btn, Chip, Icon, Switch } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

interface Area {
  id: string;
  level: number;
  name: [string, string];
  on: boolean;
}

const INIT: Area[] = [
  { id: "a1", level: 0, name: ["ময়মনসিংহ বিভাগ", "Mymensingh Division"], on: true },
  { id: "a2", level: 1, name: ["ময়মনসিংহ জেলা", "Mymensingh District"], on: true },
  { id: "a3", level: 2, name: ["ময়মনসিংহ সদর", "Mymensingh Sadar"], on: true },
  { id: "a4", level: 3, name: ["কাচিঝুলি", "Kachijhuli"], on: true },
  { id: "a5", level: 3, name: ["গাঙ্গিনারপাড়", "Ganginarpar"], on: true },
  { id: "a6", level: 3, name: ["চরপাড়া", "Charpara"], on: true },
  { id: "a7", level: 3, name: ["টাউন হল", "Town Hall"], on: true },
  { id: "a8", level: 3, name: ["মাসকান্দা", "Maskanda"], on: true },
  { id: "a9", level: 3, name: ["বাউ ক্যাম্পাস", "BAU Campus"], on: true },
  { id: "a10", level: 3, name: ["মেডিকেল কলেজ", "Medical College"], on: false },
  { id: "a11", level: 0, name: ["ঢাকা বিভাগ", "Dhaka Division"], on: false },
];

const NEARBY: [string, string][] = [
  ["গাঙ্গিনারপাড়", "Ganginarpar"],
  ["চরপাড়া", "Charpara"],
  ["টাউন হল", "Town Hall"],
];

export default function AdminAreas() {
  const x = useT2();
  const [areas, setAreas] = useState(INIT);
  const [nearby, setNearby] = useState<string[]>(["Ganginarpar", "Charpara", "Town Hall"]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div>
      <AdminTitle
        title={x("এলাকা ব্যবস্থাপনা", "Area Management")}
        sub={x("বিভাগ, জেলা ও এলাকা নিয়ন্ত্রণ করুন", "Manage divisions, districts and areas")}
        actions={
          <Btn size="sm" icon="Plus" onClick={() => setToast(x("নতুন এলাকা যোগ করুন", "Add a new area"))}>
            {x("যোগ করুন", "Add")}
          </Btn>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card className="p-0 overflow-hidden">
          {areas.map((a) => (
            <div
              key={a.id}
              className="flex items-center gap-2 h-12 px-3 border-b border-dashed border-line last:border-0"
              style={{ paddingLeft: 12 + a.level * 22 }}
            >
              <Icon n="GripVertical" s={16} c="text-muted shrink-0" />
              <Icon
                n={a.level < 3 ? "Folder" : "MapPin"}
                s={16}
                c="text-muted shrink-0"
              />
              <span className={`flex-1 text-[14px] ${a.on ? "" : "text-muted"}`}>
                {x(a.name[0], a.name[1])}
              </span>
              <Switch
                on={a.on}
                onChange={(v) =>
                  setAreas((prev) =>
                    prev.map((r) => (r.id === a.id ? { ...r, on: v } : r)),
                  )
                }
              />
            </div>
          ))}
        </Card>

        <Card className="grid gap-3 content-start">
          <b>{x("কাছাকাছি এলাকা · কাচিঝুলি", "Nearby areas · Kachijhuli")}</b>
          <div className="flex gap-1.5 flex-wrap">
            {NEARBY.map(([bn, en]) => {
              const on = nearby.includes(en);
              return (
                <Chip
                  key={en}
                  on={on}
                  icon={on ? "Check" : undefined}
                  onClick={() =>
                    setNearby((prev) =>
                      prev.includes(en)
                        ? prev.filter((v) => v !== en)
                        : [...prev, en],
                    )
                  }
                >
                  {x(bn, en)}
                </Chip>
              );
            })}
          </div>
          <div className="text-[12px] text-muted">
            {x("ম্যাপিং দুইমুখী।", "Mapping is two-way.")}
          </div>
        </Card>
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