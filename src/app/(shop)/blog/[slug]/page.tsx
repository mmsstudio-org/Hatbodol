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
      select: { titleBn: true, titleEn: true, excerpt: true, status: true },
    })) as {
      titleBn: string;
      titleEn: string | null;
      excerpt: string;
      status: string;
    } | null;
    if (post?.titleBn && post.status === "PUBLISHED") {
      const title = `${post.titleBn} · হাতবদল`;
      const description = post.excerpt.trim().slice(0, 300);
      return {
        title,
        ...(description ? { description } : {}),
        alternates: { canonical: `/blog/${slug}` },
        openGraph: {
          type: "article",
          title,
          ...(description ? { description } : {}),
          url: `/blog/${slug}`,
        },
        twitter: {
          card: "summary_large_image",
          title,
          ...(description ? { description } : {}),
        },
      };
    }
    if (post && post.status !== "PUBLISHED") {
      return { title: "ব্লগ · হাতবদল", robots: { index: false, follow: false } };
    }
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
