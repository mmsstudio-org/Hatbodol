"use client";

import { useT2 } from "@/lib/i18n";
import { Badge, Banner, Btn } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export interface Report {
  id: string;
  urgent: boolean;
  reporter: [string, string];
  target: string;
  reason: [string, string];
  evidence: [string, string];
  status: "open" | "resolved" | "dismissed";
}

export default function ReportCard({
  report,
  onDismiss,
  onHide,
  onWarn,
  onSuspend,
}: {
  report: Report;
  onDismiss: (id: string) => void;
  onHide: (id: string) => void;
  onWarn: (id: string) => void;
  onSuspend: (id: string) => void;
}) {
  const x = useT2();

  return (
    <Card className="grid gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[13px] text-muted">
            {x(report.reporter[0], report.reporter[1])} → {report.target}
          </div>
          <b className="text-[15px]">{x(report.reason[0], report.reason[1])}</b>
        </div>
        <div className="flex gap-1.5 flex-wrap justify-end">
          <Badge t={report.urgent ? "bad" : "mute"} icon={report.urgent ? "Siren" : undefined}>
            {report.urgent ? x("জরুরি", "Urgent") : x("সাধারণ", "Normal")}
          </Badge>
          <Badge
            t={report.status === "open" ? "info" : report.status === "resolved" ? "ok" : "mute"}
          >
            {report.status === "open"
              ? x("খোলা", "Open")
              : report.status === "resolved"
                ? x("সমাধান", "Resolved")
                : x("খারিজ", "Dismissed")}
          </Badge>
        </div>
      </div>

      <div className="text-[14px] bg-surface2 rounded p-2">
        {x("প্রমাণ", "Evidence")}: “{x(report.evidence[0], report.evidence[1])}”
      </div>

      {report.urgent && (
        <Banner t="bad">
          {x(
            "অগ্রিম টাকা চাওয়ার অভিযোগ — নিরাপত্তা ঝুঁকি",
            "Complaint about advance payment — safety risk",
          )}
        </Banner>
      )}

      <div className="flex gap-2 flex-wrap">
        <Btn size="sm" v="secondary" onClick={() => onDismiss(report.id)}>
          {x("খারিজ", "Dismiss")}
        </Btn>
        <Btn size="sm" v="secondary" onClick={() => onHide(report.id)}>
          {x("বিজ্ঞাপন লুকান", "Hide listing")}
        </Btn>
        <Btn size="sm" v="secondary" onClick={() => onWarn(report.id)}>
          {x("সতর্ক করুন", "Warn")}
        </Btn>
        <Btn size="sm" v="danger" onClick={() => onSuspend(report.id)}>
          {x("বন্ধ করুন", "Suspend")}
        </Btn>
      </div>
    </Card>
  );
}
