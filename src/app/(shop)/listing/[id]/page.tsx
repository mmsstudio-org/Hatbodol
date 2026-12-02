import { Suspense } from "react";
import ListingLoader from "./_components/ListingLoader";
import ListingSkeleton from "./_components/ListingSkeleton";
import { LISTINGS } from "@/lib/data";

export function generateStaticParams() {
  return LISTINGS.map((l) => ({ id: l.id }));
}

export default function ListingPage(props: PageProps<"/listing/[id]">) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <ListingLoader params={props.params} />
    </Suspense>
  );
}
