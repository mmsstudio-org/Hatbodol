"use client";

// HatBadal — shown site-wide while a soft account deletion is
// pending: restore within the grace period or it purges.

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";

interface Status {
  pending: boolean;
  purgeAt: string | null;
}

export default function DeletionRestoreBanner() {
  const { status: sessionStatus } = useSession();
  const x = useT2();
  const [data, setData] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (sessionStatus !== "authenticated") return;
    let cancelled = false;
    fetch("/api/profile/deletion-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d?.pending) setData(d as Status);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [sessionStatus]);

  if (!data || done) return null;
  const purgeDate = data.purgeAt
    ? new Date(data.purgeAt).toLocaleDateString()
    : "";

  return (
    <div className="bg-bad-s border-b border-bad-b" role="alert">
      <div className="container py-3 flex flex-wrap items-center gap-3">
        <Icon n="TriangleAlert" s={18} c="text-bad" />
        <p className="flex-1 min-w-0 text-[14px]">
          {x(
            `আপনার অ্যাকাউন্ট মোছার অনুরোধ আছে। ${purgeDate} তারিখে স্থায়ীভাবে মুছে যাবে।`,
            `Your account is scheduled for deletion on ${purgeDate}.`,
          )}
        </p>
        <Btn
          size="sm"
          st={busy ? "disabled" : "default"}
          onClick={() => {
            setBusy(true);
            void fetch("/api/profile/restore-account", { method: "POST" })
              .then((r) => {
                if (r.ok) setDone(true);
              })
              .finally(() => setBusy(false));
          }}
        >
          {x("অ্যাকাউন্ট ফিরিয়ে আনুন", "Restore account")}
        </Btn>
      </div>
    </div>
  );
}
