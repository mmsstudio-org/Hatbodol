import type { Metadata } from "next";
import db from "@/lib/db";

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const readable = decodeURIComponent(slug)
    .replace(/[-_]+/g, " ")
    .trim();
  try {
    const post = (await db.blogPost.findUnique({
      where: { slug },
      select: { titleBn: true, titleEn: true },
    })) as { titleBn: string; titleEn: string | null } | null;
    if (post?.titleBn) return { title: `${post.titleBn} · হাতবদল` };
  } catch {
    // Fall back to the readable slug during setup/build.
  }
  return { title: `${readable || "ব্লগ"} · হাতবদল` };
}

import { Suspense } from "react";
import { SkeletonArticle } from "@/components/ui";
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
        <div className="container py-6 md:py-10">
          <SkeletonArticle label="Loading article" />
        </div>
      }
    >
      <BlogArticleClient slug={slug} />
    </Suspense>
  );
}
