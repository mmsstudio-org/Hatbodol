import { Suspense } from "react";
import PublicProfileClient from "./_components/PublicProfileClient";

// `instant = false`: dynamic, DB-backed page; renders on every request
// instead of being prerendered (the shared shell reads usePathname,
// which has no value to prerender for an unknown id).
export const instant = false;

export default function PublicProfilePage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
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
