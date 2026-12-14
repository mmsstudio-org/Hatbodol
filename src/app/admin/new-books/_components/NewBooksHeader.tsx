"use client";

import { useT2 } from "@/lib/i18n";
import { Badge, Switch, SkeletonBlock, SkeletonInline } from "@/components/ui";
import { AdminTitle } from "@/app/admin/_components/AdminUI";

export default function NewBooksHeader({
  enabled,
  loading = false,
  onChange,
}: {
  enabled: boolean;
  loading?: boolean;
  onChange: (v: boolean) => void;
}) {
  const x = useT2();

  return (
    <AdminTitle
      title={x("নতুন বই", "New Books")}
      sub={
        loading ? (
          <SkeletonInline className="h-4 w-64" />
        )
          : enabled
            ? x(
                "মডিউল চালু আছে। ইনভেন্টরি ও সেকশন এখান থেকে পরিচালনা করুন",
                "The module is live. Manage inventory and sections here",
              )
            : x(
                "ভবিষ্যতে নতুন বই বিক্রির জন্য ইনভেন্টরি ও সেকশন প্রস্তুত করুন",
                "Prepare inventory and sections for future brand-new book sales",
              )
      }
      actions={
        <>
          {loading ? (
            <SkeletonBlock className="h-6 w-24 rounded-full" />
          ) : (
            <Badge t={enabled ? "acc" : "warn"} icon={enabled ? "Eye" : "EyeOff"}>
              {enabled
                ? x("লাইভ আছে", "Live")
                : x("এখনো লাইভ নয়", "Not live yet")}
            </Badge>
          )}
          <div className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line">
            <span className="text-[13px] font-medium">
              {x("মডিউল চালু", "Module enabled")}
            </span>
            <Switch on={enabled} loading={loading} onChange={onChange} />
          </div>
        </>
      }
    />
  );
}
