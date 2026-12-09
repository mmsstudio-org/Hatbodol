import { Suspense } from "react";
import BlogArticleClient from "./_components/BlogArticleClient";

// Dynamic, DB-backed page; renders on every request instead of
// being prerendered (same reason as /listing/[id]).
export const instant = false;

export default async function BlogArticlePage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  return (
    <Suspense
      fallback={
        <div className="container py-10">
          <p className="text-[14px] text-muted">লোড হচ্ছে…</p>
        </div>
      }
    >
      <BlogArticleClient slug={slug} />
    </Suspense>
  );
}
