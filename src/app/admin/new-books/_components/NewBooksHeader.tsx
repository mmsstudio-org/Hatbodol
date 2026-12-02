"use client";

import { useT2 } from "@/lib/i18n";
import { Badge, Switch } from "@/components/ui";
import { AdminTitle } from "@/app/admin/_components/AdminUI";

export default function NewBooksHeader({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (v: boolean) => void;
}) {
  const x = useT2();

  return (
    <AdminTitle
      title={x("নতুন বই", "New Books")}
      sub={x(
        "ভবিষ্যতে নতুন বই বিক্রির জন্য ইনভেন্টরি ও সেকশন প্রস্তুত করুন",
        "Prepare inventory and sections for future brand-new book sales",
      )}
      actions={
        <>
          <Badge t="warn" icon="EyeOff">
            {x("এখনো লাইভ নয়", "Not live yet")}
          </Badge>
          <div className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line">
            <span className="text-[13px] font-medium">
              {x("মডিউল চালু", "Module enabled")}
            </span>
            <Switch on={enabled} onChange={onChange} />
          </div>
        </>
      }
    />
  );
}
