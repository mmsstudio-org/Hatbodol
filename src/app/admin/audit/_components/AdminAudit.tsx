"use client";

import { useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Chip, NativeSelect } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

const ACTIONS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["limits", ["সীমা", "Limits"]],
  ["modules", ["মডিউল", "Modules"]],
  ["moderation", ["মডারেশন", "Moderation"]],
  ["donations", ["অনুদান", "Donations"]],
];

interface Log {
  id: number;
  kind: string;
  when: [string, string];
  who: [string, string];
  action: [string, string];
  target: string;
  change: [string, string];
}

const LOGS: Log[] = [
  { id: 1, kind: "limits", when: ["আজ ১০:৪২", "Today 10:42"], who: ["প্রশাসক", "Admin"], action: ["সীমা পরিবর্তন", "Limit changed"], target: "Weekly posts", change: ["৫ → ৮", "5 → 8"] },
  { id: 2, kind: "moderation", when: ["আজ ০৯:১৫", "Today 09:15"], who: ["তানজিলা", "Tanzila"], action: ["বিজ্ঞাপন প্রত্যাখ্যান", "Listing rejected"], target: "ভর্তি পরীক্ষা MCQ ব্যাংক", change: ["কারণ: ছবি অস্পষ্ট", "Reason: blurry photos"] },
  { id: 3, kind: "donations", when: ["গতকাল", "Yesterday"], who: ["প্রশাসক", "Admin"], action: ["অনুদান যাচাই", "Donation verified"], target: "9H4K2LMQ1A", change: ["৳৫০", "৳50"] },
  { id: 4, kind: "modules", when: ["গতকাল", "Yesterday"], who: ["প্রশাসক", "Admin"], action: ["মডিউল ফ্ল্যাগ", "Module flag"], target: "Mess Seats", change: ["বন্ধ (অপরিবর্তিত)", "OFF (unchanged)"] },
  { id: 5, kind: "limits", when: ["২ দিন আগে", "2 days ago"], who: ["প্রশাসক", "Admin"], action: ["সীমা পরিবর্তন", "Limit changed"], target: "Daily proposals", change: ["৩ → ৫", "3 → 5"] },
];

export default function AdminAudit() {
  const x = useT2();
  const [filter, setFilter] = useState("all");
  const [range, setRange] = useState("7");

  const visible = LOGS.filter((l) => filter === "all" || l.kind === filter);

  return (
    <div>
      <AdminTitle
        title={x("অডিট লগ", "Audit Log")}
        sub={x("প্রশাসকের প্রতিটি পরিবর্তনের রেকর্ড", "A record of every admin change")}
        actions={
          <NativeSelect
            value={range}
            onChange={setRange}
            ariaLabel={x("সময়সীমা", "Range")}
            className="w-44"
            options={[
              { value: "7", label: x("শেষ ৭ দিন", "Last 7 days") },
              { value: "30", label: x("শেষ ৩০ দিন", "Last 30 days") },
              { value: "90", label: x("শেষ ৯০ দিন", "Last 90 days") },
            ]}
          />
        }
      />

      <div className="flex gap-2 flex-wrap mb-4">
        {ACTIONS.map(([k, label]) => (
          <Chip key={k} on={filter === k} onClick={() => setFilter(k)}>
            {x(label[0], label[1])}
          </Chip>
        ))}
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="hidden md:grid grid-cols-[130px_130px_1fr_1fr_1fr] gap-2 px-4 h-10 items-center bg-surface2 text-[12px] uppercase tracking-wide text-muted font-semibold">
          <span>{x("কখন", "When")}</span>
          <span>{x("কে", "Who")}</span>
          <span>{x("কার্যক্রম", "Action")}</span>
          <span>{x("লক্ষ্য", "Target")}</span>
          <span>{x("পরিবর্তন", "Change")}</span>
        </div>
        {visible.map((l) => (
          <div
            key={l.id}
            className="px-4 py-3 md:h-12 md:py-0 border-t border-line text-[13px] grid md:grid-cols-[130px_130px_1fr_1fr_1fr] md:items-center gap-1 md:gap-2"
          >
            <span className="text-muted md:text-ink">{x(l.when[0], l.when[1])}</span>
            <span className="font-medium">{x(l.who[0], l.who[1])}</span>
            <span>{x(l.action[0], l.action[1])}</span>
            <span className="text-muted md:text-ink">{l.target}</span>
            <span>{x(l.change[0], l.change[1])}</span>
          </div>
        ))}
      </Card>

      <p className="text-[12px] text-muted mt-3">
        {x(
          "লগ শুধু পড়া যায়, পরিবর্তন করা যায় না।",
          "The audit log is read-only.",
        )}
      </p>
    </div>
  );
}