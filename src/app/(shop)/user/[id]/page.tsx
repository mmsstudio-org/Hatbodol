import type { Metadata } from "next";
import db from "@/lib/db";
import { effectiveFullName } from "@/lib/display-name";
import {
  AREA_CHAIN_SELECT,
  formatLocation,
  locationParts,
  type AreaChainNode,
} from "@/lib/location-display";

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await props.params;
  try {
    const user = (await db.user.findUnique({
      where: { id },
      select: {
        name: true,
        firstName: true, displayName: true,
        image: true,
        area: { select: AREA_CHAIN_SELECT },
      },
    })) as {
      name: string | null;
      firstName: string | null;
      displayName: string | null;
      image: string | null;
      area: AreaChainNode | null;
    } | null;
    const displayName = user ? effectiveFullName(user) : null;
    if (user && displayName) {
      const title = `${displayName} · হাতবদল`;
      const description = user.area?.nameBn
        ? `${displayName} (${formatLocation(locationParts(user.area), "bn", true)}) এর বিজ্ঞাপন ও বিক্রির ইতিহাস হাতবদলে দেখুন।`
        : `${displayName} এর বিজ্ঞাপন ও বিক্রির ইতিহাস হাতবদলে দেখুন।`;
      const image = user.image || "/api/brand/logo";
      return {
        title,
        description,
        openGraph: {
          title,
          description,
          images: [{ url: image, alt: displayName }],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: [image],
        },
      };
    }
  } catch {
    // Fall through to the generic title during setup/build.
  }
  // Unknown user or lookup failure: never put the raw id in the title.
  return { title: "প্রোফাইল · হাতবদল" };
}

import { Suspense } from "react";
import { SkeletonProfile } from "@/components/ui";
import PublicProfileClient from "./_components/PublicProfileClient";

// `instant = false`: dynamic, DB-backed page; renders on every request
// instead of being prerendered (the shared shell reads usePathname,
// which has no value to prerender for an unknown id).
export const instant = false;

export default function PublicProfilePage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="container py-4 md:py-6">
          <SkeletonProfile label="Loading profile" />
        </div>
      }
    >
      <PublicProfileLoader params={props.params} />
    </Suspense>
  );
}

async function PublicProfileLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PublicProfileClient id={id} />;
}
