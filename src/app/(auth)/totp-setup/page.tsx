import { Suspense } from "react";
import TotpSetupClient from "./_components/TotpSetupClient";

/** Static shell; the session + status checks live in the client
 *  component inside Suspense, so the page stays prerenderable
 *  with cacheComponents enabled. */
export default function TotpSetupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg grid place-items-center p-4">
          <p className="text-[14px] text-muted">লোড হচ্ছে…</p>
        </div>
      }
    >
      <TotpSetupClient />
    </Suspense>
  );
}
