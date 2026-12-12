import type { Metadata } from "next";

export const metadata: Metadata = { title: "দুই ধাপের যাচাই · Two-step verification · হাতবদল" };

import { Suspense } from "react";
import TotpSetupClient from "./_components/TotpSetupClient";

/** Static shell; the session + status checks live in the client
 *  component inside Suspense, so the page stays prerenderable
 *  with cacheComponents enabled. */
export default function TotpSetupPage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div aria-hidden className="absolute inset-0 bg-ink/45" />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 w-full sm:w-[440px]">
            <p className="text-[14px] text-muted">লোড হচ্ছে…</p>
          </div>
        </div>
      }
    >
      <TotpSetupClient />
    </Suspense>
  );
}
