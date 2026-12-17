// HatBadal — public blog article (Phase 5).
// PUBLISHED posts only. Fetches /api/blog/[slug] client-side inside
// Suspense; the page itself renders on request (instant = false),
// the same pattern as /listing/[id].

"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import Link from "next/link";
import { useT2, useLang } from "@/lib/i18n";
import { Badge, SkeletonArticle } from "@/components/ui";
import { BlogContent } from "@/components/blog/BlogContent";
import type { ApiBlogPost } from "@/lib/blog";
import FramedImage from "@/components/FramedImage";
import { trackEvent } from "@/lib/analytics";

export default function BlogArticleClient({ slug }: { slug: string }) {
  const x = useT2();
  const lang = useLang();
  const {
    data,
    isPending,
    isError: missing,
  } = useQuery({
    queryKey: ["blog", slug],
    queryFn: () =>
      apiGet<{ item: ApiBlogPost }>(
        `/api/blog/${encodeURIComponent(slug)}`,
      ).then((d) => d.item),
  });
  const post = data ?? null;
  const viewedSlugRef = useRef("");
  useEffect(() => {
    if (!post || viewedSlugRef.current === post.slug) return;
    viewedSlugRef.current = post.slug;
    trackEvent("blog_view", {
      view_type: "article",
      slug: post.slug,
      category: post.category,
      reading_minutes: post.readingMinutes,
    });
  }, [post]);

  if (missing) {
    return (
      <div className="container py-10 grid gap-3">
        <h1 className="font-serif font-bold text-[24px]">
          {x("লেখাটি পাওয়া যায়নি", "Article not found")}
        </h1>
        <p className="text-[14px] text-muted">
          {x("লেখাটি হয়তো সরানো হয়েছে বা এখনো প্রকাশিত হয়নি।", "This article may have been removed or is not published yet.")}
        </p>
        <Link href="/blog" className="text-accent font-semibold text-[14px]">
          {x("সব লেখা দেখুন", "See all articles")}
        </Link>
      </div>
    );
  }

  if (isPending || !post) {
    return (
      <div className="container py-6 md:py-10">
        <SkeletonArticle label={x("লেখা লোড হচ্ছে", "Loading article")} />
      </div>
    );
  }

  const fmt = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "";

  return (
    <div className="container py-4 md:py-6 grid gap-6">
      <article className="grid gap-4">
        <div>
          <Link href="/blog" className="text-[14px] text-muted hover:text-accent">
            ← {x("ব্লগ", "Blog")}
          </Link>
          <h1 className="font-serif font-bold text-[26px] md:text-[32px] leading-snug mt-2">
            {lang === "en" && post.titleEn ? post.titleEn : post.titleBn}
          </h1>
          <div className="flex items-center gap-2 text-[13px] text-muted mt-3 flex-wrap">
            <Badge t="mute">{post.category}</Badge>
            <span>{fmt(post.publishedAt)}</span>
            <span>·</span>
            <span>
              {post.readingMinutes} {x("মিনিট পড়া", "min read")}
            </span>
            {post.authorName && (
              <>
                <span>·</span>
                <span>{post.authorName}</span>
              </>
            )}
          </div>
        </div>

        {/* Blog exception: article cover is 2:1 at full
            container width, centre crop at rest, full image
            revealed on hover/focus/active. */}
        {post.coverImageUrl && (
          <FramedImage
            src={post.coverImageUrl}
            alt=""
            sizes="(max-width: 900px) 100vw, 1200px"
            mode="crop-reveal"
            aspectClass="aspect-[2/1]"
            className="rounded-lg border border-line"
          />
        )}

        <div className="blog-article">
          <BlogContent content={post.content} />
        </div>

        {post.tags.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {post.tags.map((t) => (
              <span
                key={t}
                className="px-3 h-8 grid place-items-center rounded-full bg-surface2 border border-line text-[13px]"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </article>

      {post.related.length > 0 && (
        <section className="grid gap-3">
          <h2 className="font-serif font-bold text-[20px]">
            {x("আরও পড়ুন", "Read more")}
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {post.related.map((r) => (
              <Link
                key={r.id}
                href={`/blog/${r.slug}`}
                className="bg-surface border border-line rounded-lg p-4 hover:border-accent block h-full"
              >
                <p className="text-[12px] text-accent font-semibold">{r.category}</p>
                <h3 className="font-serif font-bold text-[16px] leading-snug mt-1">
                  {lang === "en" && r.titleEn ? r.titleEn : r.titleBn}
                </h3>
                <p className="text-[13px] text-muted mt-1 line-clamp-2">{r.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
