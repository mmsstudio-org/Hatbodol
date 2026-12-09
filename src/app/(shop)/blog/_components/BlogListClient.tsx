// HatBodol — public blog list (Phase 5).
// PUBLISHED posts only, newest first, title search + category filter,
// shared Pagination. Cover: the post's uploaded/Drive image when set,
// otherwise a flat title cover in the BookCover style (deterministic
// palette from the title).

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useT2, useLang } from "@/lib/i18n";
import { Btn, Chip, Pagination } from "@/components/ui";
import type { ApiBlogCard } from "@/lib/blog";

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
  const [items, setItems] = useState<ApiBlogCard[]>([]);
  const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/blog?q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}&page=${page}`,
    )
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as {
          items: ApiBlogCard[];
          total: number;
          totalPages: number;
          categories: { category: string; count: number }[];
        };
        setItems(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setCategories(data.categories);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
        setTotal(0);
        setTotalPages(1);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [q, category, page]);

  const changeCategory = (c: string) => {
    setLoading(true);
    setCategory(c);
    setPage(1);
  };

  const changePage = (p: number) => {
    setLoading(true);
    setPage(p);
  };

  const search = () => {
    setLoading(true);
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

      <div className="flex gap-2 flex-wrap items-center">
        <Chip on={category === ""} onClick={() => changeCategory("")}>
          {x("সব", "All")}
        </Chip>
        {categories.map((c) => (
          <Chip key={c.category} on={category === c.category} onClick={() => changeCategory(c.category)}>
            {c.category} ({lang === "bn" ? c.count.toLocaleString("bn-BD") : c.count})
          </Chip>
        ))}
        <span className="flex-1" />
        <span className="flex gap-2">
          <input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") search();
            }}
            placeholder={x("শিরোনাম খুঁজুন…", "Search titles…")}
            className="h-10 px-3 rounded-[6px] bg-surface border border-line outline-none text-[14px] focus:border-accent w-52"
          />
          <Btn size="sm" onClick={search} icon="Search">
            {x("খুঁজুন", "Search")}
          </Btn>
        </span>
      </div>

      {loading ? (
        <p className="text-[14px] text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>
      ) : items.length === 0 ? (
        <p className="text-[14px] text-muted">
          {x("এখনো কোনো লেখা প্রকাশিত হয়নি।", "No articles published yet.")}
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {items.map((p) => (
            <Link
              key={p.id}
              href={`/blog/${p.slug}`}
              className="bg-surface border border-line rounded-lg overflow-hidden hover:border-accent block"
            >
              <div className="aspect-[16/9] overflow-hidden">
                {p.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImageUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <BlogCover title={p.titleBn} />
                )}
              </div>
              <div className="p-4 grid gap-1.5">
                <div className="flex items-center gap-2 text-[12px] text-muted flex-wrap">
                  <span className="font-semibold text-accent">{p.category}</span>
                  <span>·</span>
                  <span>{fmt(p.publishedAt)}</span>
                  <span>·</span>
                  <span>
                    {p.readingMinutes} {x("মিনিট", "min")}
                  </span>
                </div>
                <h2 className="font-serif font-bold text-[18px] leading-snug">{p.titleBn}</h2>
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
