// HatBodol — public blog article (Phase 5).
// PUBLISHED posts only. Fetches /api/blog/[slug] client-side inside
// Suspense; the page itself renders on request (instant = false),
// the same pattern as /listing/[id].

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useT2, useLang } from "@/lib/i18n";
import { Badge } from "@/components/ui";
import { BlogContent } from "@/components/blog/BlogContent";
import type { ApiBlogPost } from "@/lib/blog";

export default function BlogArticleClient({ slug }: { slug: string }) {
  const x = useT2();
  const lang = useLang();
  const [post, setPost] = useState<ApiBlogPost | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/blog/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!res.ok) throw new Error("not found");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        setPost((d as { item: ApiBlogPost }).item);
      })
      .catch(() => {
        if (cancelled) return;
        setMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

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

  if (!post) {
    return (
      <div className="container py-10">
        <p className="text-[14px] text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>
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
            {post.titleBn}
          </h1>
          {post.titleEn && (
            <p className="text-[15px] text-muted mt-1">{post.titleEn}</p>
          )}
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

        {post.coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverImageUrl}
            alt=""
            className="w-full rounded-lg border border-line"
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
                className="bg-surface border border-line rounded-lg p-4 hover:border-accent block"
              >
                <p className="text-[12px] text-accent font-semibold">{r.category}</p>
                <h3 className="font-serif font-bold text-[16px] leading-snug mt-1">
                  {r.titleBn}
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
