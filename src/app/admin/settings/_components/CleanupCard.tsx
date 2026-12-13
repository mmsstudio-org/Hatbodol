// HatBodol — run garbage cleanup now (Site Settings).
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
        setResult(
          x(
            `পুরনো টোকেন মোছা: ${num(d.staleTokensDeleted, lang)}, বিক্রি হওয়া বিজ্ঞাপন পরিষ্কার: ${num(d.soldListingsCleaned, lang)}, ছবি মোছা: ${num(d.soldImagesDeleted, lang)}${d.soldImageFailures ? `, ব্যর্থ: ${num(d.soldImageFailures, lang)} (পরের বার আবার চেষ্টা হবে)` : ""}`,
            `Stale tokens deleted: ${d.staleTokensDeleted}, sold listings cleaned: ${d.soldListingsCleaned}, images deleted: ${d.soldImagesDeleted}${d.soldImageFailures ? `, failed: ${d.soldImageFailures} (retried next run)` : ""}`,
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
          "প্রতিদিন নিজে নিজেই চলে। এখনই চালালে পুরনো পুশ টোকেন আর বিক্রি হওয়া বিজ্ঞাপনের পুরনো ছবি মুছে যাবে। বিজ্ঞাপনের রেকর্ড থেকে যাবে।",
          "This also runs automatically every day. Running it now deletes stale push tokens and old sold listing images. Listing records stay.",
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
