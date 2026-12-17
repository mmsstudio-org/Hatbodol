// HatBadal — shared list page for a Phase 4 future module.
// One client component serves all five module lists (mess seats,
// household items, mess-leaving bundle, giveaway, book swap): it
// fetches GET /api/listings?module=<flag key> with search, area and
// sort filters, and renders the shared ListingCard grid with the
// shared Pagination. The page itself stays behind a ModuleGate, so
// a module whose flag is OFF never renders this at all. Mess seats
// get a gender filter (ছেলে / মেয়ে); the gender tag is mandatory
// on every seat listing, enforced server-side at create time.

"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import {
  Btn,
  Icon,
  NativeSelect,
  Segmented,
  SkeletonBlock,
  SkeletonInline,
} from "@/components/ui";
import { cardToL, type ApiListingCard } from "@/lib/shop";
import ListingsResults from "@/app/(shop)/listings/_components/ListingsResults";
import { numBn, type Sort, type View } from "@/app/(shop)/listings/_components/shared";
import { safeSearchParams, trackEvent } from "@/lib/analytics";
import { LISTING_SORT_OPTIONS } from "@/lib/listing-sort";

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

export default function ModuleListClient({
  moduleKey,
  route,
  title,
  subtitle,
  searchPlaceholder,
  bannerText,
}: {
  moduleKey: string;
  route: string;
  title: [string, string];
  subtitle: [string, string];
  searchPlaceholder: [string, string];
  bannerText: [string, string];
}) {
  const x = useT2();
  const lang = useLang();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [area, setArea] = useState("all");
  const [gender, setGender] = useState<"all" | "MALE" | "FEMALE">("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [view, setView] = useState<View>("grid");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 400);
    return () => clearTimeout(t);
  }, [q]);

  const { data: areasData, isPending: areasLoading } = useQuery({
    queryKey: ["areas"],
    queryFn: () =>
      apiGet<{ areas: AreaOpt[] }>("/api/areas").then((d) => (Array.isArray(d?.areas) ? d.areas : [])),
  });
  const areas = Array.isArray(areasData) ? areasData : [];

  const feedParams = new URLSearchParams({
    module: moduleKey,
    page: String(page),
    sort,
  });
  if (debouncedQ) feedParams.set("q", debouncedQ);
  if (area !== "all") feedParams.set("area", area);
  const {
    data: feed,
    isFetching: loading,
    isError: loadError,
    refetch: refetchFeed,
  } = useQuery({
    queryKey: ["listings", moduleKey, page, sort, debouncedQ, area],
    queryFn: () => apiGet<FeedResponse>(`/api/listings?${feedParams.toString()}`),
  });
  const items = feed?.items ?? [];
  const total = feed?.total ?? 0;
  const totalPages = Math.max(1, feed?.totalPages ?? 1);

  const visible = items
    .filter((c) => gender === "all" || c.gender === gender)
    .map(cardToL);
  const moduleViewKeyRef = useRef("");
  const listKeyRef = useRef("");
  const searchKeyRef = useRef("");
  useEffect(() => {
    if (moduleViewKeyRef.current === moduleKey) return;
    moduleViewKeyRef.current = moduleKey;
    trackEvent("module_view", { module_key: moduleKey, page_path: route });
  }, [moduleKey, route]);
  useEffect(() => {
    if (!feed) return;
    const key = [moduleKey, page, sort, debouncedQ, area, gender, feed.total].join("|");
    if (listKeyRef.current === key) return;
    listKeyRef.current = key;
    trackEvent("view_item_list", {
      item_list_id: moduleKey,
      module: moduleKey,
      area_slug: area,
      sort,
      page,
      item_count: visible.length,
      total_count: feed.total,
      has_search: Boolean(debouncedQ),
    });
  }, [feed, moduleKey, page, sort, debouncedQ, area, gender, visible.length]);
  useEffect(() => {
    if (!debouncedQ) return;
    const key = [moduleKey, debouncedQ, area].join("|");
    if (searchKeyRef.current === key) return;
    searchKeyRef.current = key;
    trackEvent("search", {
      ...safeSearchParams(debouncedQ),
      module: moduleKey,
      area_slug: area,
    });
  }, [moduleKey, debouncedQ, area]);

  const clearFilters = () => {
    setPage(1);
    setQ("");
    setArea("all");
    setGender("all");
  };

  return (
    <div className="container py-4 md:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif font-bold text-[24px] md:text-[28px] leading-tight">
            {x(title[0], title[1])}
          </h1>
          <div className="text-[14px] text-muted">
            {loading && !feed ? (
              <SkeletonInline className="h-4 w-28" />
            ) : (
              `${lang === "bn" ? numBn(total) : total} ${x("টি লিস্টিং", "listings")}`
            )}
            {" · "}
            {x(subtitle[0], subtitle[1])}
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
            className="w-48"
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
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder={x(searchPlaceholder[0], searchPlaceholder[1])}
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

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <NativeSelect
          ariaLabel={x("এলাকা", "Area")}
          value={area}
          onChange={(v) => {
            setPage(1);
            setArea(v);
          }}
          className="w-44"
          disabled={areasLoading}
          options={[
            { value: "all", label: x("সব এলাকা", "All areas") },
            ...areas.map((a) => ({
              value: a.slug,
              label: x(a.nameBn, a.nameEn),
            })),
          ]}
        />
        {areasLoading && (
          <SkeletonBlock className="h-9 w-24 rounded-full" />
        )}
        <span className="sm:hidden">
          <NativeSelect
            ariaLabel={x("সাজান", "Sort")}
            value={sort}
            onChange={(v) => {
              setPage(1);
              setSort(v as Sort);
            }}
            className="w-48"
            options={LISTING_SORT_OPTIONS.map(([v, bn, en]) => ({
              value: v,
              label: x(bn, en),
            }))}
          />
        </span>
        {moduleKey === "mess_seats" && (
          <NativeSelect
            ariaLabel={x("মেসের ধরন", "Mess type")}
            value={gender}
            onChange={(v) => { setGender(v as typeof gender); setPage(1); }}
            className="w-44"
            options={[
              { value: "all", label: x("সব মেস", "All mess") },
              { value: "MALE", label: x("ছেলেদের মেস", "Boys mess") },
              { value: "FEMALE", label: x("মেয়েদের মেস", "Girls mess") },
            ]}
          />
        )}
      </div>

      {loadError ? (
        <div className="mt-6 border border-dashed border-line rounded-lg p-8 text-center grid gap-2 justify-items-center bg-surface">
          <div className="font-serif font-bold text-[17px]">
            {x("তালিকা লোড হয়নি", "Listings did not load")}
          </div>
          <p className="text-[14px] text-muted">{x("আবার চেষ্টা করুন।", "Please try again.")}</p>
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
          hrefBase={route}
          bannerText={bannerText}
        />
      )}
    </div>
  );
}
