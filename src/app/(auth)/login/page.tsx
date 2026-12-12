import type { Metadata } from "next";

export const metadata: Metadata = { title: "লগইন · Login · হাতবদল" };

import { Suspense } from "react";
import LoginClient from "./_components/LoginClient";

/** Static shell; the session check and the ?error= message live in the
 *  client component inside Suspense, so the page stays prerenderable
 *  with cacheComponents enabled. */
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg grid place-items-center p-4">
          <p className="text-[14px] text-muted">লোড হচ্ছে…</p>
        </div>
      }
    >
      <LoginClient />
    </Suspense>
  );
}
