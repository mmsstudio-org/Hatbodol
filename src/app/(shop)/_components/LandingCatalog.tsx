// HatBodol — home catalogue sections, wired to the real database
// (Batch 2 Step 8). Category cards, fresh books and one section per
// enabled module all load from the server (GET /api/categories,
// GET /api/listings?module=, GET /api/new-books); nothing here reads
// the static sample data in src/lib/data.ts any more. Every section
// with no data shows a proper Bangla empty message. The hero above
// stays static by design; these sections are client components with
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
import { SectionHead } from "./LandingParts";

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
  label: [string, string];
  sub: [string, string];
  empty: [string, string];
}

const MODULE_SECTIONS: ModuleSection[] = [
  {
    key: "new_books",
    route: "/new-books",
    label: ["নতুন বই", "New Books"],
    sub: ["দোকানের নতুন বই, সদ্য স্টকে এসেছে", "Brand-new books, freshly stocked"],
    empty: ["এখনো কোনো নতুন বই নেই", "No new books yet"],
  },
  {
    key: "mess_seats",
    route: "/mess-seats",
    label: ["মেস সিট", "Mess Seats"],
    sub: ["কাছাকাছি মেসে খালি সিট", "Vacant mess seats nearby"],
    empty: ["এখনো কোনো মেস সিট নেই", "No mess seats yet"],
  },
  {
    key: "household_items",
    route: "/household",
    label: ["গৃহস্থালি জিনিস", "Household Items"],
    sub: ["মেস জীবনের দরকারি জিনিসপত্র", "Everyday things for mess life"],
    empty: ["এখনো কোনো গৃহস্থালি জিনিস নেই", "No household items yet"],
  },
  {
    key: "mess_leaving_bundle",
    route: "/mess-leaving",
    label: ["মেস ছাড়ছি", "Mess Leaving Bundles"],
    sub: ["একসাথে পুরো সেট, এক দামে", "A full set together, at one price"],
    empty: ["এখনো কোনো মেস ছাড়ছি বান্ডেল নেই", "No mess-leaving bundles yet"],
  },
  {
    key: "giveaway",
    route: "/giveaway",
    label: ["ফ্রি দিচ্ছি", "Giveaway"],
    sub: ["টাকা নয়, শুধু দিয়ে দেওয়া", "Free to a good home, no money involved"],
    empty: ["এখনো ফ্রি দেওয়ার মতো কিছু নেই", "Nothing free to give away yet"],
  },
  {
    key: "book_swap",
    route: "/book-swap",
    label: ["বই অদলবদল", "Book Swap"],
    sub: ["তোমার বই দাও, অন্য বই নাও", "Give your book, take another"],
    empty: ["এখনো অদলবদলের কোনো বই নেই", "No books for swapping yet"],
  },
];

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
function ModuleHomeSection({ meta }: { meta: ModuleSection }) {
  const x = useT2();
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
        <div className="container py-12 md:py-16">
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
      <div className="container py-12 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHead
            eyebrow={x(meta.label[0], meta.label[1])}
            title={x(meta.label[0], meta.label[1])}
            sub={x(meta.sub[0], meta.sub[1])}
          />
          <Link
            href={meta.route}
            className="inline-flex items-center gap-1 text-accent font-semibold text-[14px]"
          >
            {x("সব দেখুন", "View all")}
            <Icon n="ArrowRight" s={16} />
          </Link>
        </div>
        {meta.key === "new_books" ? (
          <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            {(items as ApiNewBook[]).slice(0, 6).map((b) => (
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
                  <Price
                    p={b.price}
                    o={b.mrp > b.price ? b.mrp : undefined}
                  />
                  <p className="text-[13px]">
                    {b.stock <= 0 ? (
                      <span className="text-bad">{x("স্টক শেষ", "Out of stock")}</span>
                    ) : (
                      <span className="text-accent">{x("স্টকে আছে", "In stock")}</span>
                    )}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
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
            {n(feed?.total ?? items.length)} {x("টি বিজ্ঞাপন", "listings")}
          </p>
        )}
      </div>
    </section>
  );
}

export default function LandingCatalog() {
  const x = useT2();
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
        (d) => d.categories,
      ),
  });
  const categories = categoriesData ?? [];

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
      {/* ------------------------- Section-wise books ----------------------- */}
      <section className="container py-12 md:py-16">
        <SectionHead
          eyebrow={x("শ্রেণি অনুযায়ী", "By section")}
          title={x("শ্রেণি ও পরীক্ষা অনুযায়ী বই", "Books by class and exam")}
          sub={x(
            "আপনার শ্রেণি বেছে নিয়ে সরাসরি সেই বিভাগের বিজ্ঞাপন দেখুন।",
            "Pick your class to jump straight into that section.",
          )}
        />
        {loadingCategories && !categoriesData ? (
          <LoadingBox kind="categories" label={x("শ্রেণি লোড হচ্ছে", "Loading sections")} />
        ) : categoriesError ? (
          <EmptyBox
            title={x("শ্রেণি লোড হয়নি", "Sections did not load")}
            sub={x("আবার চেষ্টা করুন।", "Please try again.")}
          />
        ) : categories.length === 0 ? (
          <EmptyBox
            title={x("এখনো কোনো শ্রেণি নেই", "No sections yet")}
            sub={x("শ্রেণি যোগ হলে এখানে দেখা যাবে।", "Sections will appear here once added.")}
          />
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => (
              <Link
                key={c.key}
                href={`/listings?category=${c.key}`}
                className="group bg-surface border border-line rounded-lg p-4 flex items-center gap-3 hover:border-accent transition-colors"
              >
                <span className="w-11 h-11 rounded-lg bg-accent-s text-accent grid place-items-center shrink-0">
                  <Icon n="BookMarked" s={22} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[15px] group-hover:text-accent">
                    {x(c.labelBn, c.labelEn)}
                  </div>
                  <div className="text-[14px] font-semibold text-ink">
                    {n(c.count)} {x("টি বিজ্ঞাপন", "listings")}
                  </div>
                </div>
                <Icon n="ChevronRight" s={18} c="text-muted" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------- Featured listings ------------------------ */}
      <section className="border-y border-line bg-surface">
        <div className="container py-12 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SectionHead
              eyebrow={x("সাম্প্রতিক", "Recent")}
              title={x("সদ্য পোস্ট করা বই", "Freshly posted books")}
            />
            <Link
              href="/listings"
              className="inline-flex items-center gap-1 text-accent font-semibold text-[14px]"
            >
              {x("সব বিজ্ঞাপন দেখুন", "View all listings")}
              <Icon n="ArrowRight" s={16} />
            </Link>
          </div>
          {loadingFresh && !fresh ? (
            <LoadingBox label={x("বই লোড হচ্ছে", "Loading books")} />
          ) : freshError ? (
            <EmptyBox
              title={x("তালিকা লোড হয়নি", "Listings did not load")}
              sub={x("আবার চেষ্টা করুন।", "Please try again.")}
            />
          ) : featured.length === 0 ? (
            <EmptyBox
              title={x("এখনো কোনো বই নেই", "No books yet")}
              sub={x("নতুন বিজ্ঞাপন এলে এখানে দেখা যাবে।", "New listings will appear here.")}
            />
          ) : (
            <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              {featured.map((l) => (
                <ListingCard key={l.id} d={l} href={`/listing/${l.slug ?? l.id}`} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* --------------------- One section per enabled module --------------- */}
      {enabledModules.map((m) => (
        <ModuleHomeSection key={m.key} meta={m} />
      ))}
    </>
  );
}
