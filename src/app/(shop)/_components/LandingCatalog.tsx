// HatBadal — home catalogue sections, wired to the real database
// (Batch 2 Step 8). Category cards, fresh books and one section per
// enabled module all load from the server (GET /api/categories,
// GET /api/listings?module=, GET /api/new-books); nothing here reads
// the static sample data in src/lib/data.ts any more. Every section
// with no data shows a proper empty message. Section copy comes
// from Site Settings; these sections are client components with
// useQuery, so the build never touches the database.

"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useLang, useT2, num } from "@/lib/i18n";
import {
  BookCover,
  Icon,
  ListingCard,
  Price,
  SkeletonBlock,
  SkeletonCardGrid,
} from "@/components/ui";
import { cardToL, type ApiListingCard } from "@/lib/shop";
import { isModuleOn, useModules } from "@/lib/modules-client";
import { useHomeCopy, type HomeCopy } from "@/lib/home-copy-client";
import { SectionHead } from "./LandingParts";
import { ImageFrame } from "@/components/FramedImage";

interface CategoryOpt {
  key: string;
  labelBn: string;
  labelEn: string;
  count: number;
}

interface FeedResponse {
  items: ApiListingCard[];
  total: number;
  totalPages: number;
}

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

/** One home section per module. Kept client-side on purpose: the
 *  server module map (src/lib/modules.ts) imports the database, so
 *  this list mirrors its keys, routes and labels for the home page. */
interface ModuleSection {
  key: string;
  route: string;
}

// Section titles are the module labels from the database
// (Admin > Modules); subheadings are Site Settings copy
// (home_module_<key>_sub).
const MODULE_SECTIONS: ModuleSection[] = [
  { key: "new_books", route: "/new-books" },
  { key: "mess_seats", route: "/mess-seats" },
  { key: "household_items", route: "/household" },
  { key: "mess_leaving_bundle", route: "/mess-leaving" },
  { key: "giveaway", route: "/giveaway" },
  { key: "book_swap", route: "/book-swap" },
];

/** Grid classes sized to the item count, so one or two cards
 *  look intentional instead of leaving most of a row empty. */
function sparseGrid(count: number): string {
  if (count <= 1) return "mt-6 grid gap-4 sm:w-1/2 lg:w-1/3";
  if (count === 2) return "mt-6 grid gap-4 sm:grid-cols-2 lg:w-2/3";
  return "mt-6 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4";
}

function EmptyBox({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mt-6 border border-dashed border-line rounded-lg p-8 text-center bg-surface">
      <div className="font-serif font-bold text-[17px]">{title}</div>
      {sub && <p className="text-[14px] text-muted mt-1">{sub}</p>}
    </div>
  );
}

function LoadingBox({
  label,
  kind = "listings",
}: {
  label: string;
  kind?: "categories" | "listings";
}) {
  if (kind === "categories") {
    return (
      <div
        className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        aria-label={label}
        aria-busy="true"
      >
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4"
            aria-hidden
          >
            <SkeletonBlock className="h-11 w-11 rounded-lg" />
            <div className="grid flex-1 gap-2">
              <SkeletonBlock className="h-4 w-3/4" />
              <SkeletonBlock className="h-3.5 w-1/2" />
            </div>
            <SkeletonBlock className="h-5 w-5 rounded-full" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <SkeletonCardGrid
      cards={6}
      label={label}
      className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4"
    />
  );
}

/** One enabled module's home section: its own feed query, its own
 *  grid, its own empty message. New Books has its own catalogue API
 *  and card shape; every other module reuses the listings feed. */
function ModuleHomeSection({ meta, copy }: { meta: ModuleSection; copy: HomeCopy }) {
  const x = useT2();
  const c = useHomeCopy(copy);
  const modules = useModules();
  const flag = modules?.find((m) => m.key === meta.key);
  const listingsWord = (count: number) =>
    count === 1 ? x(c("home_listings_suffix"), "listing") : c("home_listings_suffix");
  const title = flag ? x(flag.labelBn, flag.labelEn) : "";
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const { data: feed, isFetching: loadingFeed, isError: feedError } = useQuery<{
    items: ApiNewBook[] | ApiListingCard[];
    total: number;
  }>({
    queryKey: ["home-module", meta.key],
    queryFn: () =>
      meta.key === "new_books"
        ? apiGet<{ items: ApiNewBook[]; total: number }>(
            "/api/new-books?page=1",
          ).then((d) => ({ items: d.items, total: d.total }))
        : apiGet<FeedResponse>(
            `/api/listings?module=${meta.key}&page=1`,
          ).then((d) => ({ items: d.items, total: d.total })),
  });
  const items = feed?.items ?? [];
  if (loadingFeed && !feed) {
    return (
      <section className="border-t border-line bg-surface" aria-busy="true">
        <div className="container py-10 md:py-14">
          <div className="grid gap-2" aria-hidden>
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-8 w-64" />
            <SkeletonBlock className="h-4 w-80" />
          </div>
          <LoadingBox label={x("বিভাগ লোড হচ্ছে", "Loading section")} />
        </div>
      </section>
    );
  }
  if (feedError || items.length === 0) return null;

  return (
    <section className="border-t border-line bg-surface">
      <div className="container py-10 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHead
            eyebrow={title}
            title={title}
            sub={c(`home_module_${meta.key}_sub`)}
          />
          <Link
            href={meta.route}
            className="inline-flex items-center gap-1 text-accent font-semibold text-[14px]"
          >
            {c("home_view_all")}
            <Icon n="ArrowRight" s={16} />
          </Link>
        </div>
        {meta.key === "new_books" ? (
          <div className={sparseGrid(Math.min(items.length, 6))}>
            {(items as ApiNewBook[]).slice(0, 6).map((b) => (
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
                  <Price
                    p={b.price}
                    o={b.mrp > b.price ? b.mrp : undefined}
                  />
                  <p className="text-[13px]">
                    {b.stock <= 0 ? (
                      <span className="text-bad">{c("home_stock_out")}</span>
                    ) : (
                      <span className="text-accent">{c("home_stock_in")}</span>
                    )}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className={sparseGrid(Math.min(items.length, 6))}>
            {(items as ApiListingCard[]).slice(0, 6).map((l) => (
              <ListingCard
                key={l.id}
                d={cardToL(l)}
                href={`/listing/${l.slug ?? l.id}`}
              />
            ))}
          </div>
        )}
        {items.length > 0 && (
          <p className="mt-4 text-[13px] text-muted">
            {n(feed?.total ?? items.length)} {listingsWord(feed?.total ?? items.length)}
          </p>
        )}
      </div>
    </section>
  );
}

export default function LandingCatalog({
  copy,
  afterBooks,
}: {
  copy: HomeCopy;
  afterBooks?: React.ReactNode;
}) {
  const x = useT2();
  const c = useHomeCopy(copy);
  const listingsWord = (count: number) =>
    count === 1 ? x(c("home_listings_suffix"), "listing") : c("home_listings_suffix");
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  const modules = useModules();

  const {
    data: categoriesData,
    isFetching: loadingCategories,
    isError: categoriesError,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      apiGet<{ categories: CategoryOpt[] }>("/api/categories").then(
        (d) => (Array.isArray(d?.categories) ? d.categories : []),
      ),
  });
  const categories = Array.isArray(categoriesData) ? categoriesData : [];

  const {
    data: fresh,
    isFetching: loadingFresh,
    isError: freshError,
  } = useQuery({
    queryKey: ["listings", "home", "books"],
    queryFn: () =>
      apiGet<FeedResponse>("/api/listings?module=books&page=1"),
  });
  const featured = (fresh?.items ?? []).slice(0, 6).map(cardToL);

  const enabledModules = MODULE_SECTIONS.filter((m) =>
    isModuleOn(modules, m.key),
  );

  return (
    <>
      {/* ------------------------- Featured listings ------------------------ */}
      <section className="border-y border-line bg-surface">
        <div className="container py-10 md:py-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SectionHead eyebrow={c("home_fresh_eyebrow")} title={c("home_fresh_title")} />
            <Link
              href="/listings"
              className="inline-flex items-center gap-1 text-accent font-semibold text-[14px]"
            >
              {c("home_fresh_view_all")}
              <Icon n="ArrowRight" s={16} />
            </Link>
          </div>
          {loadingFresh && !fresh ? (
            <LoadingBox label={x("বই লোড হচ্ছে", "Loading books")} />
          ) : freshError ? (
            <EmptyBox title={c("home_fresh_error_title")} sub={c("home_try_again")} />
          ) : featured.length === 0 ? (
            <EmptyBox title={c("home_fresh_empty_title")} sub={c("home_fresh_empty_sub")} />
          ) : (
            <div className={sparseGrid(featured.length)}>
              {featured.map((l) => (
                <ListingCard key={l.id} d={l} href={`/listing/${l.slug ?? l.id}`} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tutors sit right after the books sections, before other modules. */}
      {afterBooks}

      {/* --------------------- One section per enabled module --------------- */}
      {enabledModules.map((m) => (
        <ModuleHomeSection key={m.key} meta={m} copy={copy} />
      ))}

      {/* ------------------------- Section-wise books ----------------------- */}
      <section className="container py-10 md:py-14">
        <SectionHead
          eyebrow={c("home_catalog_eyebrow")}
          title={c("home_catalog_title")}
          sub={c("home_catalog_sub")}
        />
        {loadingCategories && !categoriesData ? (
          <LoadingBox kind="categories" label={x("শ্রেণি লোড হচ্ছে", "Loading sections")} />
        ) : categoriesError ? (
          <EmptyBox title={c("home_catalog_error_title")} sub={c("home_try_again")} />
        ) : categories.length === 0 ? (
          <EmptyBox title={c("home_catalog_empty_title")} sub={c("home_catalog_empty_sub")} />
        ) : (
          <div className="mt-6 flex flex-wrap gap-3">
            {categories.map((cat) => (
              <Link
                key={cat.key}
                href={`/listings?category=${cat.key}`}
                className="group bg-surface border border-line rounded-lg p-4 flex items-center gap-3 hover:border-accent transition-colors flex-1 basis-full sm:basis-[calc(50%-6px)] lg:basis-[calc(25%-9px)]"
              >
                <span className="w-11 h-11 rounded-lg bg-accent-s text-accent grid place-items-center shrink-0">
                  <Icon n="BookMarked" s={22} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[15px] group-hover:text-accent">
                    {x(cat.labelBn, cat.labelEn)}
                  </div>
                  <div className="text-[14px] font-semibold text-ink">
                    {n(cat.count)} {listingsWord(cat.count)}
                  </div>
                </div>
                <Icon n="ChevronRight" s={18} c="text-muted" />
              </Link>
            ))}
          </div>
        )}
      </section>

    </>
  );
}
