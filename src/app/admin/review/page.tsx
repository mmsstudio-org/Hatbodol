import type { Metadata } from "next";

export const metadata: Metadata = { title: "পর্যালোচনা · Review · Admin · হাতবদল" };

import { Suspense } from "react";
import AdminReview from "./_components/AdminReview";

// This page is a client component behind AdminShell's client-side
// role gate, so it cannot take part in instant navigation: without
// this opt-out Next.js reports the segment as dropped from
// instant-navigation validation at runtime (same as /admin).
export const instant = false;

export default function AdminReviewPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-3" aria-busy="true" aria-label="Loading review queue">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 skeleton-shimmer rounded-lg border border-line bg-surface" aria-hidden />
          ))}
        </div>
      }
    >
      <AdminReview />
    </Suspense>
  );
}
