import { Suspense } from "react";
import ListingLoader from "./_components/ListingLoader";
import ListingSkeleton from "./_components/ListingSkeleton";

// No generateStaticParams: listing ids come from the database, so the
// page loads its data client-side from /api/listings/[id].
// `instant = false`: this is a dynamic, DB-backed page; it renders on
// every request instead of being prerendered (the shared shell reads
// usePathname, which has no value to prerender for an unknown id).
export const instant = false;

export default function ListingPage(props: PageProps<"/listing/[id]">) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <ListingLoader params={props.params} />
    </Suspense>
  );
}
