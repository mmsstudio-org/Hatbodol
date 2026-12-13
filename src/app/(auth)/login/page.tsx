import type { Metadata } from "next";

export const metadata: Metadata = { title: "লগইন · Login · হাতবদল" };

import { Suspense } from "react";
import { SkeletonAuthCard } from "@/components/ui";
import LoginClient from "./_components/LoginClient";

/** Static shell; the session check and the ?error= message live in the
 *  client component inside Suspense, so the page stays prerenderable
 *  with cacheComponents enabled. */
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg grid place-items-center p-4">
          <div className="w-full rounded-lg border border-line bg-surface p-5 sm:w-[440px]">
            <SkeletonAuthCard label="Loading login" />
          </div>
        </div>
      }
    >
      <LoginClient />
    </Suspense>
  );
}
