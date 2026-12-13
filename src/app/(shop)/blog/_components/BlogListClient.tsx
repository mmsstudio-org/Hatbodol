// HatBodol — public blog list (Phase 5).
// PUBLISHED posts only, newest first, title search + category filter,
// shared Pagination. Cover: the post's uploaded/Drive image when set,
// otherwise a flat title cover in the BookCover style (deterministic
// palette from the title).

"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import Link from "next/link";
import { useT2, useLang } from "@/lib/i18n";
import {
  Btn,
  Chip,
  Empty,
  Pagination,
  SkeletonCardGrid,
} from "@/components/ui";
import type { ApiBlogCard } from "@/lib/blog";
import OptimizedImage from "@/components/OptimizedImage";
import { trackEvent } from "@/lib/analytics";

const PER_PAGE = 8;

const COVERS: [string, string][] = [
  ["#2E5E4E", "#E8D9A8"],
  ["#8A3B2A", "#F2E3C6"],
  ["#2F4B6E", "#EADFC0"],
  ["#6B5A2A", "#F4ECD0"],
  ["#3B2F44", "#E6D8C3"],
];

function coverIndex(title: string): number {
  let h = 0;
  for (let i = 0; i < title.length; i++) {
    h = (h * 31 + title.charCodeAt(i)) % 997;
  }
  return h % COVERS.length;
}

function BlogCover({ title }: { title: string }) {
  const [bg, fg] = COVERS[coverIndex(title || "blog")];
  return (
    <div
      className="w-full h-full grid place-items-center p-6"
      style={{ background: bg }}
      aria-label={title}
    >
      <div className="text-center" style={{ color: fg }}>
        <div className="font-serif font-bold text-[20px] leading-snug line-clamp-4">
          {title}
        </div>
        <div className="h-px w-12 mx-auto mt-4" style={{ background: fg, opacity: 0.6 }} />
        <div className="text-[12px] mt-3 opacity-80">হাতবদল</div>
      </div>
    </div>
  );
}

export default function BlogListClient() {
  const x = useT2();
  const lang = useLang();
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");

  const { data, isFetching: loading, isError: loadError, refetch } = useQuery({
    queryKey: ["blog", q, category, page],
    queryFn: () =>
      apiGet<{
        items: ApiBlogCard[];
        total: number;
        totalPages: number;
        categories: { category: string; count: number }[];
      }>(
        `/api/blog?q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}&page=${page}`,
      ),
  });
  const items = data?.items ?? [];
  const blogViewFired = useRef(false);
  useEffect(() => {
    if (blogViewFired.current) return;
    blogViewFired.current = true;
    trackEvent("blog_view", { view_type: "list", page_path: "/blog" });
  }, []);
  const categories = data?.categories ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const changeCategory = (c: string) => {
    setCategory(c);
    setPage(1);
  };

  const changePage = (p: number) => {
    setPage(p);
  };

  const search = () => {
    setQ(qInput.trim());
    setPage(1);
  };

  const fmt = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "";

  return (
    <div className="container py-4 md:py-6 grid gap-4">
      <div>
        <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
          {x("হাতবদল ব্লগ", "HatBodol Blog")}
        </h1>
        <p className="text-[14px] text-muted mt-1">
          {x(
            "নিরাপদে বই কেনাবেচার গাইড, পরীক্ষার বইয়ের খবর আর ময়মনসিংহের ছাত্রছাত্রীদের কাজের লেখা।",
            "Guides to buying and selling books safely, exam book notes, and useful reads for Mymensingh students.",
          )}
        </p>
      </div>

      <div className="flex gap-2 flex-wrap items-center rounded-lg border border-line bg-surface p-2">
        <Chip on={category === ""} onClick={() => changeCategory("")}>
          {x("সব", "All")}
        </Chip>
        {categories.map((c) => (
          <Chip key={c.category} on={category === c.category} onClick={() => changeCategory(c.category)}>
            {c.category} ({lang === "bn" ? c.count.toLocaleString("bn-BD") : c.count})
          </Chip>
        ))}
        <span className="flex gap-2 items-stretch w-full sm:w-80 sm:ml-auto">
          <input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") search();
            }}
            placeholder={x("শিরোনাম খুঁজুন…", "Search titles…")}
            className="h-11 px-3 rounded-[6px] bg-surface border border-line outline-none text-[14px] focus:border-accent flex-1 min-w-0"
          />
          <Btn onClick={search} icon="Search">
            {x("খুঁজুন", "Search")}
          </Btn>
        </span>
      </div>

      {loading ? (
        <SkeletonCardGrid
          cards={6}
          label={x("ব্লগ লোড হচ্ছে", "Loading blog")}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        />
      ) : loadError ? (
        <Empty
          icon="TriangleAlert"
          title={x("ব্লগ লোড হয়নি", "Blog did not load")}
          text={x("আবার চেষ্টা করুন।", "Please try again.")}
          action={
            <Btn size="sm" v="secondary" onClick={() => void refetch()}>
              {x("আবার চেষ্টা", "Retry")}
            </Btn>
          }
        />
      ) : items.length === 0 ? (
        <Empty
          icon="BookOpen"
          title={
            q || category
              ? x("কিছু পাওয়া যায়নি", "Nothing found")
              : x("এখনো কোনো লেখা নেই", "No articles yet")
          }
          text={
            q || category
              ? x("অন্য শব্দ বা বিভাগ দিয়ে খুঁজে দেখুন।", "Try another search or category.")
              : x("লেখা প্রকাশিত হলে এখানে দেখা যাবে।", "Articles will appear here once published.")
          }
          action={
            q || category ? (
              <Btn
                size="sm"
                v="secondary"
                onClick={() => {
                  setQ("");
                  setQInput("");
                  changeCategory("");
                }}
              >
                {x("সব লেখা দেখুন", "Show all articles")}
              </Btn>
            ) : undefined
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((p) => (
            <Link
              key={p.id}
              href={`/blog/${p.slug}`}
              className="bg-surface border border-line rounded-lg overflow-hidden hover:border-accent flex flex-col h-full"
            >
              <div className="relative aspect-[16/9] overflow-hidden">
                {p.coverImageUrl ? (
                  <OptimizedImage
                    src={p.coverImageUrl}
                    alt=""
                    sizes="(max-width: 640px) 100vw, 600px"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <BlogCover title={lang === "en" && p.titleEn ? p.titleEn : p.titleBn} />
                )}
              </div>
              <div className="p-4 grid gap-1.5">
                <div className="flex items-center gap-2 text-[12px] text-muted flex-wrap">
                  <span className="font-semibold text-accent">{p.category}</span>
                  <span>·</span>
                  <span>{fmt(p.publishedAt)}</span>
                  <span>·</span>
                  <span>
                    {lang === "bn" ? p.readingMinutes.toLocaleString("bn-BD") : p.readingMinutes} {x("মিনিট", "min")}
                  </span>
                </div>
                <h2 className="font-serif font-bold text-[18px] leading-snug">{lang === "en" && p.titleEn ? p.titleEn : p.titleBn}</h2>
                <p className="text-[14px] text-muted leading-relaxed line-clamp-2">{p.excerpt}</p>
                {p.authorName && (
                  <p className="text-[12px] text-muted">{p.authorName}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        total={total}
        perPage={PER_PAGE}
        onChange={changePage}
      />
    </div>
  );
}
