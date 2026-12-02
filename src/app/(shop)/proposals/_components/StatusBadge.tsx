"use client";

import { useT2 } from "@/lib/i18n";
import { Badge } from "@/components/ui";
import type { Proposal } from "@/lib/data";

export default function StatusBadge({
  status,
}: {
  status: Proposal["status"];
}) {
  const x = useT2();
  const map: Record<
    Proposal["status"],
    { t: "info" | "ok" | "warn" | "mute"; label: [string, string] }
  > = {
    pending: { t: "info", label: ["অপেক্ষমাণ", "Pending"] },
    accepted: { t: "ok", label: ["গৃহীত", "Accepted"] },
    reserved: { t: "warn", label: ["রিজার্ভড", "Reserved"] },
    past: { t: "mute", label: ["সম্পন্ন", "Completed"] },
  };
  const m = map[status];
  return <Badge t={m.t}>{x(m.label[0], m.label[1])}</Badge>;
}
