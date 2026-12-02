"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Badge, Banner, Btn, Icon, Segmented } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

interface Report {
  id: string;
  urgent: boolean;
  reporter: [string, string];
  target: string;
  reason: [string, string];
  evidence: [string, string];
  status: "open" | "resolved" | "dismissed";
}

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
          <Card key={r.id} className="grid gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[13px] text-muted">
                  {x(r.reporter[0], r.reporter[1])} → {r.target}
                </div>
                <b className="text-[15px]">{x(r.reason[0], r.reason[1])}</b>
              </div>
              <div className="flex gap-1.5 flex-wrap justify-end">
                <Badge t={r.urgent ? "bad" : "mute"} icon={r.urgent ? "Siren" : undefined}>
                  {r.urgent ? x("জরুরি", "Urgent") : x("সাধারণ", "Normal")}
                </Badge>
                <Badge
                  t={r.status === "open" ? "info" : r.status === "resolved" ? "ok" : "mute"}
                >
                  {r.status === "open"
                    ? x("খোলা", "Open")
                    : r.status === "resolved"
                      ? x("সমাধান", "Resolved")
                      : x("খারিজ", "Dismissed")}
                </Badge>
              </div>
            </div>

            <div className="text-[14px] bg-surface2 rounded p-2">
              {x("প্রমাণ", "Evidence")}: “{x(r.evidence[0], r.evidence[1])}”
            </div>

            {r.urgent && (
              <Banner t="bad">
                {x(
                  "অগ্রিম টাকা চাওয়ার অভিযোগ — নিরাপত্তা ঝুঁকি",
                  "Complaint about advance payment — safety risk",
                )}
              </Banner>
            )}

            <div className="flex gap-2 flex-wrap">
              <Btn
                size="sm"
                v="secondary"
                onClick={() => setStatus(r.id, "dismissed", x("খারিজ করা হয়েছে", "Dismissed"))}
              >
                {x("খারিজ", "Dismiss")}
              </Btn>
              <Btn
                size="sm"
                v="secondary"
                onClick={() => setStatus(r.id, "resolved", x("বিজ্ঞাপন লুকানো হয়েছে", "Listing hidden"))}
              >
                {x("বিজ্ঞাপন লুকান", "Hide listing")}
              </Btn>
              <Btn
                size="sm"
                v="secondary"
                onClick={() => setStatus(r.id, "resolved", x("ব্যবহারকারীকে সতর্ক করা হয়েছে", "User warned"))}
              >
                {x("সতর্ক করুন", "Warn")}
              </Btn>
              <Btn
                size="sm"
                v="danger"
                onClick={() => setStatus(r.id, "resolved", x("ব্যবহারকারী বন্ধ করা হয়েছে", "User suspended"))}
              >
                {x("বন্ধ করুন", "Suspend")}
              </Btn>
            </div>
          </Card>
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