// HatBadal — Firebase push status for the admin notifications
// panel (moved out of Site Settings, 14 Dec 2026). Booleans and
// device count only, never secret values.

"use client";

import { useEffect, useState } from "react";
import { Badge, SkeletonInline } from "@/components/ui";
import { num, useLang, useT2 } from "@/lib/i18n";

interface PushAdminStatus {
  serverConfigured: boolean;
  clientConfigured: boolean;
  topic: string;
  tokenCount: number;
  missingClientEnv?: string[];
  missingServerEnv?: string[];
  projectIdMatch?: boolean | null;
  privateKey?: {
    present: boolean;
    beginsWithHeader: boolean;
    endsWithFooter: boolean;
    wrappedInQuotes: boolean;
  };
  linkScheme?: string;
  adminInitError?: string | null;
}

export default function PushStatusCard() {
  const x = useT2();
  const lang = useLang();
  const [status, setStatus] = useState<PushAdminStatus | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/push/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (cancelled) return;
        if (d) setStatus(d as PushAdminStatus);
        else setStatusFailed(true);
      })
      .catch(() => {
        if (!cancelled) setStatusFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const configured = status?.serverConfigured && status?.clientConfigured;

  return (
    <div className="grid gap-3">
      {status === null && !statusFailed ? (
        <SkeletonInline className="h-6 w-56" />
      ) : status === null ? (
        <p className="text-[13px] text-bad" role="alert">
          {x(
            "পুশের অবস্থা জানা যায়নি। পেজ আবার লোড করুন।",
            "Push status could not be loaded. Reload the page.",
          )}
        </p>
      ) : (
        <div className="flex items-center gap-2 flex-wrap text-[13px]">
          {configured ? (
            <Badge t="ok" icon="BadgeCheck">
              {x("Firebase পুশ চালু আছে", "Firebase push is configured")}
            </Badge>
          ) : (
            <Badge t="warn" icon="EyeOff">
              {x("Firebase পুশ সেটআপ হয়নি", "Firebase push is not configured")}
            </Badge>
          )}
          <span className="text-muted">
            {x(
              `নিবন্ধিত ডিভাইস: ${num(status.tokenCount, lang)}`,
              `Registered devices: ${status.tokenCount}`,
            )}
          </span>
        </div>
      )}
      {status !== null &&
        ((status.missingClientEnv?.length ?? 0) > 0 ||
          (status.missingServerEnv?.length ?? 0) > 0 ||
          status.projectIdMatch === false ||
          status.adminInitError) && (
          <div className="rounded-lg bg-warn-s border border-warn-b px-3 py-2 text-[12.5px] leading-relaxed grid gap-1">
            {(status.missingClientEnv?.length ?? 0) > 0 && (
              <span>
                {x("ব্রাউজারের মান নেই: ", "Missing browser values: ")}
                <code>{status.missingClientEnv?.join(", ")}</code>
              </span>
            )}
            {(status.missingServerEnv?.length ?? 0) > 0 && (
              <span>
                {x("সার্ভারের মান নেই: ", "Missing server values: ")}
                <code>{status.missingServerEnv?.join(", ")}</code>
              </span>
            )}
            {status.projectIdMatch === false && (
              <span>
                {x(
                  "ব্রাউজার আর সার্ভারের Firebase project এক নয়। দুটোই একই project থেকে নিন।",
                  "Browser and server Firebase projects differ. Use the same project for both.",
                )}
              </span>
            )}
            {status.privateKey?.present &&
              (!status.privateKey.beginsWithHeader ||
                !status.privateKey.endsWithFooter) && (
                <span>
                  {x(
                    "FIREBASE_PRIVATE_KEY-এর আকার ঠিক মনে হচ্ছে না। BEGIN/END PRIVATE KEY অংশসহ পুরোটা বসান।",
                    "FIREBASE_PRIVATE_KEY looks malformed. Paste the whole key including BEGIN/END PRIVATE KEY lines.",
                  )}
                </span>
              )}
            {status.adminInitError && (
              <span>
                {x("Firebase চালু হতে পারেনি: ", "Firebase init failed: ")}
                <code>{status.adminInitError}</code>
              </span>
            )}
            <span className="text-muted">
              {x(
                "মান বদলালে dev server রিস্টার্ট করুন, তারপর এই পেজ আবার লোড করুন।",
                "After changing values, restart the dev server, then reload this page.",
              )}
            </span>
          </div>
        )}
      {!configured && status !== null && (
        <p className="rounded-lg bg-surface2 border border-line px-3 py-2 text-[12.5px] text-muted leading-relaxed">
          {x(
            "সার্ভারের .env ফাইলে Firebase-এর মানগুলো বসিয়ে সার্ভার রিস্টার্ট করুন। ধাপে ধাপে নির্দেশনা docs/firebase-push.md ফাইলে আছে। সেটআপ না হওয়া পর্যন্ত অ্যাপের ভিতরের নোটিফিকেশন আগের মতোই চলবে।",
            "Set the Firebase values in the server .env and restart. Step by step guide: docs/firebase-push.md. Until then, in-app notifications keep working as before.",
          )}
        </p>
      )}
    </div>
  );
}
