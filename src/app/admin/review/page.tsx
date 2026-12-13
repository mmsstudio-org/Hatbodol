import type { Metadata } from "next";

export const metadata: Metadata = { title: "পর্যালোচনা · Review · Admin · হাতবদল" };

import { Suspense } from "react";
import AdminReview from "./_components/AdminReview";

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
