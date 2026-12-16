// HatBodol — listings feed, wired to the real database.
// GET /api/listings (8 per page) with category / area / search /
// condition / max-price / sort filters. Categories and areas come
// from the database too; nothing here is hard-coded sample data.

"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import {
  Btn,
  Icon,
  NativeSelect,
  Segmented,
  SkeletonInline,
} from "@/components/ui";
import { cardToL, type ApiListingCard } from "@/lib/shop";
import FiltersPanel from "./FiltersPanel";
import { useDrawerMount } from "@/components/ui/use-overlay";
import ListingsResults from "./ListingsResults";
import { numBn, type Cond, type Sort, type View } from "./shared";
import { safeSearchParams, trackEvent } from "@/lib/analytics";
import { LISTING_SORT_OPTIONS } from "@/lib/listing-sort";

interface CategoryOpt {
  key: string;
  labelBn: string;
  labelEn: string;
}
interface AreaOpt {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
}

interface FeedResponse {
  items: ApiListingCard[];
  total: number;
  totalPages: number;
}

export default function ListingsClient() {
  const x = useT2();
  const lang = useLang();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [typed, setTyped] = useState<string | null>(null);
  const [debouncedQ, setDebouncedQ] = useState("");
  const query = (typed ?? params.get("q") ?? "").trim();
  const [category, setCategory] = useState(
    () => params.get("category") ?? "all",
  );
  const [conditions, setConditions] = useState<Cond[]>([]);
  const [maxPrice, setMaxPrice] = useState(1200);
  const [area, setArea] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [view, setView] = useState<View>("grid");
  const [filterOpen, setFilterOpen] = useState(false);
  const { mounted: filterMounted, visible: filterVisible } = useDrawerMount(
    filterOpen,
    () => setFilterOpen(false),
  );
  const [page, setPage] = useState(1);

  const { data: categoriesData, isPending: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      apiGet<{ categories: CategoryOpt[] }>("/api/categories").then(
        (d) => (Array.isArray(d?.categories) ? d.categories : []),
      ),
  });
  const categories = Array.isArray(categoriesData) ? categoriesData : [];

  // Keep the filters in sync when navigation changes the URL
  // from outside this page (home category cards, drawer search):
  // the client component can stay mounted in the router cache,
  // so initial state alone would keep showing the old filter.
  const paramCategory = params.get("category") ?? "all";
  const paramQ = params.get("q") ?? "";
  const lastParamRef = useRef({ category: paramCategory, q: paramQ });
  useEffect(() => {
    const last = lastParamRef.current;
    if (last.category !== paramCategory) {
      last.category = paramCategory;
      setCategory(paramCategory);
      setPage(1);
    }
    if (last.q !== paramQ) {
      last.q = paramQ;
      setTyped(null);
      setPage(1);
    }
  }, [paramCategory, paramQ]);

  // An unknown category in the URL (old link, typo) falls back
  // to all categories once the real list has loaded, instead of
  // a blank select over an empty feed.
  const effectiveCategory =
    categories.length > 0 &&
    category !== "all" &&
    !categories.some((c) => c.key === category)
      ? "all"
      : category;
  const { data: areasData, isPending: areasLoading } = useQuery({
    queryKey: ["areas"],
    queryFn: () =>
      apiGet<{ areas: AreaOpt[] }>("/api/areas").then((d) => (Array.isArray(d?.areas) ? d.areas : [])),
  });
  const areas = Array.isArray(areasData) ? areasData : [];
  // Weekly posts left is a nice-to-have; signed-out users get 401.
  const { data: profileData } = useQuery({
    queryKey: ["profile"],
    queryFn: () =>
      apiGet<{ weeklyPosts?: { used: number; limit: number; left: number } }>(
        "/api/profile",
      ).catch(() => null),
  });
  const postsLeft = profileData?.weeklyPosts ?? null;

  // Debounce the search box so typing does not refetch on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  // Feed query. Cached data stays on screen while a filter change
  // refetches, so lists feel instant on revisit.
  const conditionParam =
    conditions.length === 1 ? conditions[0] : "";
  const feedParams = new URLSearchParams({
    page: String(page),
    sort,
  });
  if (debouncedQ) feedParams.set("q", debouncedQ);
  if (effectiveCategory !== "all") feedParams.set("category", effectiveCategory);
  if (area !== "all") feedParams.set("area", area);
  if (conditionParam) {
    feedParams.set(
      "condition",
      conditionParam === "new" ? "NEW" : conditionParam === "fair" ? "FAIR" : "GOOD",
    );
  }
  if (maxPrice < 1200) feedParams.set("maxPrice", String(maxPrice));
  const {
    data: feed,
    isFetching: loading,
    isError: loadError,
    refetch: refetchFeed,
  } = useQuery({
    queryKey: [
      "listings",
      "books",
      page,
      sort,
      debouncedQ,
      effectiveCategory,
      area,
      conditionParam,
      maxPrice,
    ],
    queryFn: ({ signal }) =>
      apiGet<FeedResponse>(`/api/listings?${feedParams.toString()}`, {
        signal,
      }),
  });
  const items = feed?.items ?? [];
  const total = feed?.total ?? 0;
  const moduleViewFired = useRef(false);
  const listKeyRef = useRef("");
  const searchKeyRef = useRef("");
  useEffect(() => {
    if (moduleViewFired.current) return;
    moduleViewFired.current = true;
    trackEvent("module_view", { module_key: "books", page_path: "/listings" });
  }, []);
  useEffect(() => {
    if (!feed) return;
    const key = ["books", page, sort, debouncedQ, effectiveCategory, area, conditionParam, maxPrice, feed.total].join("|");
    if (listKeyRef.current === key) return;
    listKeyRef.current = key;
    trackEvent("view_item_list", {
      item_list_id: "books",
      module: "books",
      category: effectiveCategory,
      area_slug: area,
      sort,
      page,
      item_count: feed.items.length,
      total_count: feed.total,
      has_search: Boolean(debouncedQ),
    });
  }, [feed, page, sort, debouncedQ, effectiveCategory, area, conditionParam, maxPrice]);
  useEffect(() => {
    if (!debouncedQ) return;
    const key = [debouncedQ, effectiveCategory, area].join("|");
    if (searchKeyRef.current === key) return;
    searchKeyRef.current = key;
    trackEvent("search", {
      ...safeSearchParams(debouncedQ),
      module: "books",
      category: effectiveCategory,
      area_slug: area,
    });
  }, [debouncedQ, effectiveCategory, area]);
  const totalPages = Math.max(1, feed?.totalPages ?? 1);

  const toggleCondition = (c: Cond) => {
    setPage(1);
    setConditions((prev) =>
      prev.includes(c) ? prev.filter((v) => v !== c) : [...prev, c],
    );
  };

  const clearFilters = () => {
    setPage(1);
    setConditions([]);
    setMaxPrice(1200);
    setArea("all");
    setCategory("all");
    lastParamRef.current.category = "all";
    const next = new URLSearchParams(params.toString());
    next.delete("category");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const changeCategory = (c: string) => {
    setPage(1);
    setCategory(c);
    const next = new URLSearchParams(params.toString());
    if (c === "all") next.delete("category");
    else next.set("category", c);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const activeFilterCount =
    conditions.length + (maxPrice < 1200 ? 1 : 0) + (area !== "all" ? 1 : 0);

  const filters = (
    <FiltersPanel
      conditions={conditions}
      toggleCondition={toggleCondition}
      maxPrice={maxPrice}
      setMaxPrice={(n) => {
        setPage(1);
        setMaxPrice(n);
      }}
      area={area}
      setArea={(a) => {
        setPage(1);
        setArea(a);
      }}
      areas={areas}
      areasLoading={areasLoading}
      onClear={clearFilters}
    />
  );

  const selectedCategory = categories.find((c) => c.key === effectiveCategory);
  const selectedArea = areas.find((a) => a.slug === area);
  const heading = debouncedQ
    ? x(`"${debouncedQ}" খোঁজার ফলাফল`, `Results for "${debouncedQ}"`)
    : selectedCategory && selectedArea
      ? x(
          `${selectedArea.nameBn} এলাকায় ${selectedCategory.labelBn} বই`,
          `${selectedCategory.labelEn} books in ${selectedArea.nameEn}`,
        )
      : selectedCategory
        ? x(
            `সব এলাকায় ${selectedCategory.labelBn} বই`,
            `${selectedCategory.labelEn} books in all areas`,
          )
        : selectedArea
          ? x(
              `${selectedArea.nameBn} এলাকার বই`,
              `Books in ${selectedArea.nameEn}`,
            )
          : x("সব এলাকার বই", "Books in all areas");

  const visible = items.map(cardToL);
  const postsText =
    postsLeft === null
      ? null
      : lang === "bn"
        ? `এই সপ্তাহে ${numBn(postsLeft.left)}/${numBn(postsLeft.limit)}টি পোস্ট বাকি`
        : `${postsLeft.left}/${postsLeft.limit} posts left this week`;

  return (
    <div className="container">
      <div className="flex">
      <aside className="hidden lg:block w-64 shrink-0 py-6">
        <div className="sticky top-20 rounded-lg border border-line bg-surface p-5">
          {filters}
        </div>
      </aside>

      <section className="flex-1 min-w-0">
        <div className="py-4 md:py-6 lg:pl-6 xl:pl-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-serif font-bold text-[24px] md:text-[28px] leading-tight">
                {heading}
              </h1>
              <div className="text-[14px] text-muted">
                {loading && !feed ? (
                  <SkeletonInline className="h-4 w-28" />
                ) : (
                  `${lang === "bn" ? numBn(total) : total} ${total === 1 ? x("টি লিস্টিং", "listing") : x("টি লিস্টিং", "listings")}`
                )}
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <Segmented
                items={[x("গ্রিড", "Grid"), x("লিস্ট", "List")]}
                active={view === "grid" ? 0 : 1}
                onChange={(i) => setView(i === 0 ? "grid" : "list")}
              />
              <NativeSelect
                ariaLabel={x("সাজান", "Sort")}
                value={sort}
                onChange={(v) => {
                  setPage(1);
                  setSort(v as Sort);
                }}
                className="w-48 shrink-0"
                options={LISTING_SORT_OPTIONS.map(([v, bn, en]) => ({
                  value: v,
                  label: x(bn, en),
                }))}
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line">
            <Icon n="Search" s={18} c="text-muted" />
            <input
              value={typed ?? params.get("q") ?? ""}
              onChange={(e) => {
                setTyped(e.target.value);
                setPage(1);
              }}
              placeholder={x("বই, লেখক খুঁজুন", "Search books")}
              className="flex-1 bg-transparent outline-none min-w-0 text-[15px] placeholder:text-muted"
            />
            {(typed ?? params.get("q")) && (
              <button
                type="button"
                aria-label={x("মুছুন", "Clear")}
                onClick={() => setTyped("")}
                className="text-muted cursor-pointer"
              >
                <Icon n="X" s={16} />
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <NativeSelect
              ariaLabel={x("শ্রেণি", "Category")}
              value={effectiveCategory}
              onChange={changeCategory}
              disabled={categoriesLoading}
              className="w-full sm:w-64"
              options={[
                { value: "all", label: x("সব শ্রেণি", "All categories") },
                ...categories.map((c) => ({
                  value: c.key,
                  label: x(c.labelBn, c.labelEn),
                })),
              ]}
            />
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg px-3 h-11 text-[13px] border border-line bg-surface cursor-pointer shrink-0"
            >
              <Icon n="SlidersHorizontal" s={14} />
              {x("ফিল্টার", "Filter")}
              {activeFilterCount > 0 && (
                <span className="ml-0.5 text-accent font-semibold">
                  ({lang === "bn" ? numBn(activeFilterCount) : activeFilterCount})
                </span>
              )}
            </button>
            <div className="lg:hidden w-36 shrink-0 sm:w-48">
              <NativeSelect
                ariaLabel={x("সাজান", "Sort")}
                value={sort}
                onChange={(v) => {
                  setPage(1);
                  setSort(v as Sort);
                }}
                options={LISTING_SORT_OPTIONS.map(([v, bn, en]) => ({
                  value: v,
                  label: x(bn, en),
                }))}
              />
            </div>
            <button
              type="button"
              onClick={() => setView(view === "grid" ? "list" : "grid")}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg px-3 h-11 text-[13px] border border-line bg-surface cursor-pointer shrink-0"
            >
              <Icon n={view === "grid" ? "List" : "Grid"} s={14} />
              {view === "grid" ? x("লিস্ট", "List") : x("গ্রিড", "Grid")}
            </button>
          </div>

          {postsText && (
            <div className="mt-4 flex items-center gap-2 text-[13px] bg-surface2 rounded-lg px-3 py-2">
              <Icon n="PenLine" s={16} />
              {postsText}
            </div>
          )}

          {loadError ? (
            <div className="mt-6 border border-dashed border-line rounded-lg p-8 text-center grid gap-2 justify-items-center bg-surface">
              <div className="font-serif font-bold text-[17px]">
                {x("তালিকা লোড হয়নি", "Listings did not load")}
              </div>
              <p className="text-[14px] text-muted">
                {x("আবার চেষ্টা করুন।", "Please try again.")}
              </p>
              <Btn
                size="sm"
                v="secondary"
                onClick={() => {
                  setPage(1);
                  void refetchFeed();
                }}
              >
                {x("আবার চেষ্টা", "Retry")}
              </Btn>
            </div>
          ) : (
            <ListingsResults
              loading={loading && !feed}
              visible={visible}
              view={view}
              pages={totalPages}
              current={page}
              total={total}
              perPage={8}
              onPage={(p) => {
                setPage(p);
              }}
              onClear={clearFilters}
            />
          )}
        </div>
      </section>

      {filterMounted && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setFilterOpen(false)}
            className={`backdrop-fade absolute inset-0 bg-black/50 ${filterVisible ? "opacity-100" : "opacity-0"}`}
          />
          <div
            className={`drawer-panel absolute bottom-0 inset-x-0 bg-surface rounded-t-2xl max-h-[85dvh] overflow-y-auto p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] ${filterVisible ? "translate-y-0" : "translate-y-full"}`}
          >
            <div className="w-10 h-1 rounded-full bg-line mx-auto mb-4" />
            {filters}
            <div className="sticky bottom-0 bg-surface pt-4 mt-4 border-t border-line flex gap-2">
              <Btn v="secondary" full onClick={clearFilters}>
                {x("মুছুন", "Clear")}
              </Btn>
              <Btn full onClick={() => setFilterOpen(false)}>
                {x("দেখুন", "Show results")}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
