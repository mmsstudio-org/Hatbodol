import { Suspense } from "react";
import ListingDetail from "@/components/shop/ListingDetail";
import { LISTINGS } from "@/lib/data";

export function generateStaticParams() {
  return LISTINGS.map((l) => ({ id: l.id }));
}

function ListingSkeleton() {
  return (
    <div className="max-w-[1160px] mx-auto w-full p-4 md:p-6">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="aspect-[4/3] rounded-lg bg-surface2 animate-pulse" />
        <div className="grid gap-3 content-start">
          <div className="h-8 bg-surface2 rounded w-4/5 animate-pulse" />
          <div className="h-4 bg-surface2 rounded w-1/3 animate-pulse" />
          <div className="h-10 bg-surface2 rounded w-1/2 animate-pulse" />
          <div className="h-40 bg-surface2 rounded animate-pulse" />
        </div>
      </div>
    </div>
  );
}

async function ListingLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ListingDetail id={id} />;
}

export default function ListingPage(props: PageProps<"/listing/[id]">) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <ListingLoader params={props.params} />
    </Suspense>
  );
}