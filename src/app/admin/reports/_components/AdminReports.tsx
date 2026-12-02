"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Icon, Segmented } from "@/components/ui";
import { AdminTitle } from "@/app/admin/_components/AdminUI";
import ReportCard, { type Report } from "./ReportCard";

const REPORTS: Report[] = [
  {
    id: "r1",
    urgent: true,
    reporter: ["মিম", "Mim"],
    target: "রাফি",
    reason: ["অগ্রিম টাকা চেয়েছে", "Asked for advance payment"],
    evidence: [
      "আগে ৫০০ বিকাশ করুন, তারপর বই দেব।",
      "Send 500 by bKash first, then I'll give the book.",
    ],
    status: "open",
  },
  {
    id: "r2",
    urgent: false,
    reporter: ["রাফি", "Rafi"],
    target: "বিসিএস প্রিলি সাজেশন",
    reason: ["নকল বই", "Fake book"],
    evidence: [
      "ছবি আসল বইয়ের নয়, ইন্টারনেট থেকে নেওয়া।",
      "The photo is not of the real book; taken from the internet.",
    ],
    status: "open",
  },
  {
    id: "r3",
    urgent: false,
    reporter: ["তানজিলা", "Tanzila"],
    target: "মিসির আলি সমগ্র",
    reason: ["দাম সন্দেহজনক", "Suspicious price"],
    evidence: [
      "দাম বাজারের চেয়ে অনেক কম।",
      "The price is far below market value.",
    ],
    status: "dismissed",
  },
];

export default function AdminReports() {
  const x = useT2();
  const [filter, setFilter] = useState(0);
  const [items, setItems] = useState(REPORTS);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const setStatus = (id: string, status: Report["status"], msg: string) => {
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    setToast(msg);
  };

  const dismiss = (id: string) =>
    setStatus(id, "dismissed", x("খারিজ করা হয়েছে", "Dismissed"));
  const hide = (id: string) =>
    setStatus(id, "resolved", x("বিজ্ঞাপন লুকানো হয়েছে", "Listing hidden"));
  const warn = (id: string) =>
    setStatus(id, "resolved", x("ব্যবহারকারীকে সতর্ক করা হয়েছে", "User warned"));
  const suspend = (id: string) =>
    setStatus(id, "resolved", x("ব্যবহারকারী বন্ধ করা হয়েছে", "User suspended"));

  const filtered = items.filter((r) =>
    filter === 0 ? true : filter === 1 ? r.urgent : !r.urgent,
  );

  return (
    <div>
      <AdminTitle
        title={x("রিপোর্ট প্যানেল", "Report Panel")}
        sub={x("ব্যবহারকারীর অভিযোগ দেখুন ও ব্যবস্থা নিন", "Review complaints and take action")}
        actions={
          <Segmented
            items={[x("সব", "All"), x("জরুরি", "Urgent"), x("সাধারণ", "Normal")]}
            onChange={setFilter}
          />
        }
      />

      <div className="grid gap-3 lg:grid-cols-2">
        {filtered.map((r) => (
          <ReportCard
            key={r.id}
            report={r}
            onDismiss={dismiss}
            onHide={hide}
            onWarn={warn}
            onSuspend={suspend}
          />
        ))}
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
