import type { Metadata } from "next";

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await props.params;
  const readable = decodeURIComponent(id)
    .replace(/[-_]+/g, " ")
    .trim();
  return { title: `${readable || "প্রোফাইল"} · হাতবদল` };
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
