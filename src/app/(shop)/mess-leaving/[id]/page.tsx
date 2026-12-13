import type { Metadata } from "next";
import db from "@/lib/db";

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await props.params;
  try {
    const listing = (await db.listing.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      select: { title: true, status: true },
    })) as { title: string; status: string } | null;
    if (listing?.title && listing.status === "ACTIVE")
      return { title: `${listing.title} · হাতবদল` };
  } catch {
    // Fall through to the generic title during setup/build.
  }
  return { title: "বিজ্ঞাপন · হাতবদল" };
}

import { Suspense } from "react";
import ModuleGate from "@/components/site/ModuleGate";
import ModuleDetailClient from "@/app/(shop)/_components/ModuleDetailClient";
import ListingSkeleton from "@/app/(shop)/listing/[id]/_components/ListingSkeleton";

// Dynamic, DB-backed page; renders on every request instead of
// being prerendered (same reason as /listing/[id]).
export const instant = false;

export default async function ModuleDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  return (
    <ModuleGate variant="detail" moduleKey="mess_leaving_bundle">
      <Suspense fallback={<ListingSkeleton />}>
        <ModuleDetailClient moduleKey="mess_leaving_bundle" id={id} />
      </Suspense>
    </ModuleGate>
  );
}
