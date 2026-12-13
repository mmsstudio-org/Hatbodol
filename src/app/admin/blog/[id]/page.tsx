import type { Metadata } from "next";

export const metadata: Metadata = { title: "ব্লগ সম্পাদনা · Edit Blog · Admin · হাতবদল" };

import { Suspense } from "react";
import { SkeletonForm } from "@/components/ui";
import BlogEditor from "../_components/BlogEditor";

// Dynamic page: renders on request instead of being prerendered.
// The Tiptap editor reads Math.random() during render, which the
// prerender rejects; same pattern as /listing/[id].
export const instant = false;

export default async function AdminBlogEditPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return (
    <Suspense fallback={<SkeletonForm fields={6} label="Loading blog editor" />}>
      <BlogEditor postId={id} />
    </Suspense>
  );
}
