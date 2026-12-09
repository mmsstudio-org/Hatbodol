// HatBodol — proposal status badge, from the real DB status.

"use client";

import { useT2 } from "@/lib/i18n";
import { Badge } from "@/components/ui";

export default function StatusBadge({ status }: { status: string }) {
  const x = useT2();
  const map: Record<string, { t: "info" | "ok" | "warn" | "mute"; label: [string, string] }> = {
    PENDING: { t: "info", label: ["অপেক্ষমাণ", "Pending"] },
    ACCEPTED: { t: "ok", label: ["গৃহীত", "Accepted"] },
    RESERVED: { t: "warn", label: ["রিজার্ভড", "Reserved"] },
    DONE: { t: "ok", label: ["সম্পন্ন", "Completed"] },
    DECLINED: { t: "mute", label: ["প্রত্যাখ্যাত", "Declined"] },
    RELEASED: { t: "mute", label: ["ছেড়ে দেওয়া", "Released"] },
  };
  const m = map[status] ?? { t: "mute" as const, label: [status, status] as [string, string] };
  return <Badge t={m.t}>{x(m.label[0], m.label[1])}</Badge>;
}
