import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "দুই ধাপের যাচাই",
  titleEn: "Two-step verification",
  description:
    "HatBodol · হাতবদল: ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের বই কেনা-বেচার বোর্ড।",
  path: "/totp-setup",
  noindex: true,
});

import { Suspense } from "react";
import { SkeletonAuthCard } from "@/components/ui";
import TotpSetupClient from "./_components/TotpSetupClient";

/** Static shell; the session + status checks live in the client
 *  component inside Suspense, so the page stays prerenderable
 *  with cacheComponents enabled. */
export default function TotpSetupPage() {
  return (
    <Suspense
      fallback={
        <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <div aria-hidden className="absolute inset-0 bg-black/50" />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 w-full sm:w-[440px]">
            <SkeletonAuthCard otp label="Loading two-step setup" />
          </div>
        </div>
      }
    >
      <TotpSetupClient />
    </Suspense>
  );
}
