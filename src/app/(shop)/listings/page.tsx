import { Suspense } from "react";
import ListingsClient from "@/components/shop/ListingsClient";

function ListingsSkeleton() {
  return (
    <div className="max-w-[1240px] mx-auto p-6 grid gap-4">
      <div className="h-8 w-64 bg-surface2 rounded animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="bg-surface border border-line rounded-lg overflow-hidden animate-pulse"
          >
            <div className="aspect-[4/3] bg-surface2" />
            <div className="p-3 grid gap-2">
              <div className="h-4 bg-surface2 rounded w-4/5" />
              <div className="h-3 bg-surface2 rounded w-1/2" />
              <div className="h-5 bg-surface2 rounded w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ListingsPage() {
  return (
    <Suspense fallback={<ListingsSkeleton />}>
      <ListingsClient />
    </Suspense>
  );
}
