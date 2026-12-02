import { Suspense } from "react";
import ListingsClient from "./_components/ListingsClient";
import ListingsSkeleton from "./_components/ListingsSkeleton";

export default function ListingsPage() {
  return (
    <Suspense fallback={<ListingsSkeleton />}>
      <ListingsClient />
    </Suspense>
  );
}
