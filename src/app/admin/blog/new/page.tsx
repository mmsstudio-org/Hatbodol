import type { Metadata } from "next";

export const metadata: Metadata = { title: "নতুন ব্লগ · New Blog · Admin · হাতবদল" };

import { Suspense } from "react";
import BlogEditor from "../_components/BlogEditor";

// Dynamic page: renders on request instead of being prerendered.
// The Tiptap editor reads Math.random() during render, which the
// prerender rejects; same pattern as /listing/[id].
export const instant = false;

export default function AdminBlogNewPage() {
  return (
    <Suspense fallback={<p className="text-[14px] text-muted">লোড হচ্ছে…</p>}>
      <BlogEditor />
    </Suspense>
  );
}
