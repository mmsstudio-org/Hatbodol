import type { Metadata } from "next";
import db from "@/lib/db";

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await props.params;
  const readable = decodeURIComponent(id)
    .replace(/[-_]+/g, " ")
    .trim();
  try {
    const listing = (await db.listing.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      select: { title: true, status: true },
    })) as { title: string; status: string } | null;
    // Do not leak a pending/rejected listing title through metadata;
    // only ACTIVE listings are public.
    if (listing?.title && listing.status === "ACTIVE") {
      return { title: `${listing.title} · হাতবদল` };
    }
    if (listing) return { title: "বিজ্ঞাপন · হাতবদল" };
  } catch {
    // Fall through during setup/build.
  }
  // A slug reads like words; a bare cuid must never become the title.
  const looksLikeSlug = /[-_]/.test(id) && readable.length > 0;
  return { title: `${looksLikeSlug ? readable : "বিজ্ঞাপন"} · হাতবদল` };
}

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
