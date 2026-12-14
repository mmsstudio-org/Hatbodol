// HatBodol — public new-books catalogue, wired to the real database.
// GET /api/new-books (8 per page) with search + section filter. The
// page itself stays behind a ModuleGate, so while the new_books flag
// is OFF this never renders. Stock comes from the admin inventory;
// out-of-stock books show as such instead of disappearing.

"use client";

import { toast } from "react-toastify";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import {
  BookCover,
  Chip,
  Icon,
  Pagination,
  Price,
  SkeletonCardGrid,
  SkeletonChips,
  SkeletonInline,
} from "@/components/ui";
import NewBooksHero from "./NewBooksHero";
import { ImageFrame } from "@/components/FramedImage";
import NotifyInterest from "./NotifyInterest";
import { safeSearchParams, trackEvent } from "@/lib/analytics";

interface ApiNewBook {
  id: string;
  title: string;
  author: string;
  publisher: string;
  price: number;
  mrp: number;
  stock: number;
  status: string;
  coverIndex: number;
  sectionKey: string;
  sectionBn: string;
  sectionEn: string;
}

interface SectionOpt {
  key: string;
  labelBn: string;
  labelEn: string;
}

export default function NewBooksClient() {
  const x = useT2();
  const lang = useLang();
  const [contact, setContact] = useState("");
  const [section, setSection] = useState("all");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [page, setPage] = useState(1);

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      apiGet<{ categories: SectionOpt[] }>("/api/categories").then(
        (d) => d.categories,
      ),
  });
  const sectionOpts = categoriesData ?? [];
  const sections = sectionOpts.map((c) => c.key);

  const booksParams = new URLSearchParams({ page: String(page) });
  if (debouncedQ) booksParams.set("q", debouncedQ);
  if (section !== "all") booksParams.set("section", section);
  const {
    data: booksData,
    isFetching: loading,
    isError: loadError,
  } = useQuery({
    queryKey: ["new-books", page, debouncedQ, section],
    queryFn: () =>
      apiGet<{ items: ApiNewBook[]; total: number; totalPages: number }>(
        `/api/new-books?${booksParams.toString()}`,
      ),
  });
  const books = booksData?.items ?? [];
  const total = booksData?.total ?? 0;
  const totalPages = Math.max(1, booksData?.totalPages ?? 1);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 400);
    return () => clearTimeout(t);
  }, [q]);
  const moduleViewFired = useRef(false);
  const listKeyRef = useRef("");
  const searchKeyRef = useRef("");
  useEffect(() => {
    if (moduleViewFired.current) return;
    moduleViewFired.current = true;
    trackEvent("module_view", { module_key: "new_books", page_path: "/new-books" });
  }, []);
  useEffect(() => {
    if (!booksData) return;
    const key = [page, debouncedQ, section, booksData.total].join("|");
    if (listKeyRef.current === key) return;
    listKeyRef.current = key;
    trackEvent("view_item_list", {
      item_list_id: "new_books",
      module: "new_books",
      category: section,
      page,
      item_count: booksData.items.length,
      total_count: booksData.total,
      has_search: Boolean(debouncedQ),
    });
  }, [booksData, page, debouncedQ, section]);
  useEffect(() => {
    if (!debouncedQ) return;
    const key = [debouncedQ, section].join("|");
    if (searchKeyRef.current === key) return;
    searchKeyRef.current = key;
    trackEvent("search", {
      ...safeSearchParams(debouncedQ),
      module: "new_books",
      category: section,
    });
  }, [debouncedQ, section]);

  return (
    <div>
      <NewBooksHero />

      <div className="container py-4 md:py-6">
        <div className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line">
          <Icon n="Search" s={18} c="text-muted" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder={x("নতুন বই, লেখক খুঁজুন", "Search new books")}
            className="flex-1 bg-transparent outline-none min-w-0 text-[15px] placeholder:text-muted"
          />
          {q && (
            <button
              type="button"
              aria-label={x("মুছুন", "Clear")}
              onClick={() => setQ("")}
              className="text-muted cursor-pointer"
            >
              <Icon n="X" s={16} />
            </button>
          )}
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          <Chip on={section === "all"} onClick={() => { setSection("all"); setPage(1); }}>
            {x("সব", "All")}
          </Chip>
          {loading && sectionOpts.length === 0 && (
            <SkeletonChips
              count={4}
              label={x("বিভাগ লোড হচ্ছে", "Loading sections")}
            />
          )}
          {sectionOpts.map((c) => (
            <Chip
              key={c.key}
              on={section === c.key}
              onClick={() => { setSection(c.key); setPage(1); }}
            >
              {x(c.labelBn, c.labelEn)}
            </Chip>
          ))}
        </div>

        <div className="mt-2 text-[14px] text-muted">
          {loading ? (
            <SkeletonInline className="h-4 w-24" />
          ) : (
            `${lang === "bn" ? num(total, lang) : total} ${x("টি বই", "books")}`
          )}
        </div>

        {loadError ? (
          <div className="mt-6 border border-dashed border-line rounded-lg p-8 text-center bg-surface">
            <div className="font-serif font-bold text-[17px]">
              {x("তালিকা লোড হয়নি", "Listings did not load")}
            </div>
            <p className="text-[14px] text-muted">{x("আবার চেষ্টা করুন।", "Please try again.")}</p>
          </div>
        ) : loading && books.length === 0 ? (
          <SkeletonCardGrid
            cards={8}
            label={x("নতুন বই লোড হচ্ছে", "Loading new books")}
            className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4"
          />
        ) : books.length === 0 ? (
          <div className="mt-6 border border-dashed border-line rounded-lg p-8 text-center bg-surface">
            <div className="font-serif font-bold text-[17px]">
              {x("কোনো নতুন বই নেই", "No new books yet")}
            </div>
            <p className="text-[14px] text-muted">
              {x("স্টক এলে এখানে দেখা যাবে।", "Books will appear here once stocked.")}
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
            {books.map((b) => (
              <article
                key={b.id}
                className="rounded-lg bg-surface border border-line overflow-hidden"
              >
                <ImageFrame>
                  <BookCover title={b.title} author={b.author} />
                </ImageFrame>
                <div className="p-3 grid gap-1">
                  <h3 className="font-semibold text-[15px] leading-snug line-clamp-2">
                    {b.title}
                  </h3>
                  <p className="text-[13px] text-muted">
                    {b.author} · {b.publisher}
                  </p>
                  <p className="text-[12px] text-muted">
                    {x(b.sectionBn, b.sectionEn)}
                  </p>
                  <Price
                    p={b.price}
                    o={b.mrp > b.price ? b.mrp : undefined}
                  />
                  <p className="text-[13px]">
                    {b.stock <= 0 ? (
                      <span className="text-bad">{x("স্টক শেষ", "Out of stock")}</span>
                    ) : b.stock <= 8 ? (
                      <span className="text-warn">
                        {x("কম স্টক: ", "Low stock: ")}
                        {lang === "bn" ? num(b.stock, lang) : b.stock}
                      </span>
                    ) : (
                      <span className="text-accent">{x("স্টকে আছে", "In stock")}</span>
                    )}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-6 flex justify-center">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              perPage={8}
              onChange={(p) => {
                setPage(p);
              }}
            />
          </div>
        )}
      </div>

      <NotifyInterest
        sections={sections}
        contact={contact}
        onContactChange={setContact}
        onNotify={(msg: string) => toast.success(msg)}
      />
    </div>
  );
}
