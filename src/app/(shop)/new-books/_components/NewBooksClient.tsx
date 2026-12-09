// HatBodol — public new-books catalogue, wired to the real database.
// GET /api/new-books (8 per page) with search + section filter. The
// page itself stays behind a ModuleGate, so while the new_books flag
// is OFF this never renders. Stock comes from the admin inventory;
// out-of-stock books show as such instead of disappearing.

"use client";

import { useEffect, useState } from "react";
import { useT2, useLang, num } from "@/lib/i18n";
import { BookCover, Chip, Icon, Pagination, Price } from "@/components/ui";
import SiteFooter from "@/components/site/SiteFooter";
import NewBooksHero from "./NewBooksHero";
import NotifyInterest from "./NotifyInterest";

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
  const [sections, setSections] = useState<string[]>([]);
  const [sectionOpts, setSectionOpts] = useState<SectionOpt[]>([]);
  const [section, setSection] = useState("all");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [page, setPage] = useState(1);
  const [books, setBooks] = useState<ApiNewBook[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 400);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        const cats = d.categories as SectionOpt[];
        setSectionOpts(cats);
        setSections(cats.map((c) => c.key));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const sp = new URLSearchParams({ page: String(page) });
    if (debouncedQ) sp.set("q", debouncedQ);
    if (section !== "all") sp.set("section", section);
    fetch(`/api/new-books?${sp.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as { items: ApiNewBook[]; total: number; totalPages: number };
        setBooks(data.items);
        setTotal(data.total);
        setTotalPages(Math.max(1, data.totalPages));
        setLoading(false);
        setLoadError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setBooks([]);
        setTotal(0);
        setTotalPages(1);
        setLoading(false);
        setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQ, section, page]);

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
          {loading
            ? x("লোড হচ্ছে", "Loading")
            : `${lang === "bn" ? num(total, lang) : total} ${x("টি বই", "books")}`}
        </div>

        {loadError ? (
          <div className="mt-6 border border-dashed border-line rounded-lg p-8 text-center bg-surface">
            <div className="font-serif font-bold text-[17px]">
              {x("তালিকা লোড হয়নি", "Listings did not load")}
            </div>
            <p className="text-[14px] text-muted">{x("আবার চেষ্টা করুন।", "Please try again.")}</p>
          </div>
        ) : books.length === 0 && !loading ? (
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
                <div className="aspect-[4/3]">
                  <BookCover title={b.title} author={b.author} />
                </div>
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
                setLoading(true);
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
        onNotify={setToast}
      />

      <SiteFooter />

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
