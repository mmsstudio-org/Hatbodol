// HatBadal — run garbage cleanup now (Site Settings).
// The daily cron does this automatically; this button runs the
// same batch immediately and shows the counts.

"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { Btn } from "@/components/ui";
import { num, useLang, useT2 } from "@/lib/i18n";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";

interface CleanupResult {
  staleTokensDeleted: number;
  soldListingsCleaned: number;
  soldImagesDeleted: number;
  soldImageFailures: number;
  orphanUploadsDeleted: number;
  orphanUploadsRescued: number;
  orphanUploadFailures: number;
  readNotificationsDeleted: number;
  expiredSessionsDeleted?: number;
  resolvedReportsDeleted?: number;
}

export default function CleanupCard({
  onNeedTwoFactor,
}: {
  onNeedTwoFactor: (retry: () => void) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const run = () => {
    setRunning(true);
    setResult(null);
    fetch("/api/admin/cleanup/run", { method: "POST" })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          onNeedTwoFactor(() => run());
          return;
        }
        const d = (await res.json().catch(() => null)) as
          | (CleanupResult & { error?: string })
          | null;
        if (!res.ok || !d) throw new Error(d?.error ?? "Cleanup failed");
        const failures = d.soldImageFailures + d.orphanUploadFailures;
        setResult(
          x(
            `পুরনো টোকেন মোছা: ${num(d.staleTokensDeleted, lang)}, বিক্রি হওয়া লিস্টিং পরিষ্কার: ${num(d.soldListingsCleaned, lang)}, ছবি মোছা: ${num(d.soldImagesDeleted, lang)}, সেভ না করা আপলোড মোছা: ${num(d.orphanUploadsDeleted, lang)}, ব্যক্তিগত নোটিফিকেশন মোছা: ${num(d.readNotificationsDeleted ?? 0, lang)}, মেয়াদ শেষ সেশন মোছা: ${num(d.expiredSessionsDeleted ?? 0, lang)}, সমাধান হওয়া রিপোর্ট মোছা: ${num(d.resolvedReportsDeleted ?? 0, lang)}${d.orphanUploadsRescued ? `, ব্যবহারে থাকায় রাখা হয়েছে: ${num(d.orphanUploadsRescued, lang)}` : ""}${failures ? `, ব্যর্থ: ${num(failures, lang)} (পরের বার আবার চেষ্টা হবে)` : ""}`,
            `Stale tokens deleted: ${d.staleTokensDeleted}, sold listings cleaned: ${d.soldListingsCleaned}, images deleted: ${d.soldImagesDeleted}, unsaved uploads deleted: ${d.orphanUploadsDeleted}, personal notifications deleted: ${d.readNotificationsDeleted ?? 0}, expired sessions deleted: ${d.expiredSessionsDeleted ?? 0}, resolved reports deleted: ${d.resolvedReportsDeleted ?? 0}${d.orphanUploadsRescued ? `, kept because still in use: ${d.orphanUploadsRescued}` : ""}${failures ? `, failed: ${failures} (retried next run)` : ""}`,
          ),
        );
        toast.success(x("পরিষ্কার শেষ হয়েছে।", "Cleanup finished."));
      })
      .catch((e: unknown) => {
        const message =
          e instanceof Error
            ? e.message
            : x("পরিষ্কার করা যায়নি।", "Cleanup could not run.");
        setResult(message);
        toast.error(message);
      })
      .finally(() => setRunning(false));
  };

  return (
    <div className="grid gap-2">
      <p className="text-[12.5px] text-muted leading-relaxed">
        {x(
          "প্রতিদিন নিজে নিজেই চলে। এখনই চালালে পুরনো পুশ টোকেন, বিক্রি হওয়া লিস্টিংয়ের পুরনো ছবি, সেভ না করা আপলোড আর মেয়াদ পেরোনো ব্যক্তিগত নোটিফিকেশন (পড়া ও অপঠিত দুটোই) মুছে যাবে। সিস্টেম নোটিশ মোছা হবে না। লিস্টিংয়ের রেকর্ড থেকে যাবে, সেভ করা ছবি মোছা হবে না।",
          "This also runs automatically every day. Running it now deletes stale push tokens, old sold listing images, unsaved uploads and personal notifications past retention, read and unread alike. System notices are not deleted. Listing records stay, and saved photos are never deleted.",
        )}
      </p>
      <Btn
        v="secondary"
        icon="Trash2"
        st={running ? "disabled" : "default"}
        onClick={run}
      >
        {running
          ? x("পরিষ্কার চলছে", "Cleaning")
          : x("এখনই পরিষ্কার করুন", "Run cleanup now")}
      </Btn>
      {result && <p className="text-[13px] text-muted">{result}</p>}
    </div>
  );
}
