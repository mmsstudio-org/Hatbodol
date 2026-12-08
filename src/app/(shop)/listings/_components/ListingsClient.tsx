"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useT2, useLang } from "@/lib/i18n";
import { CATEGORIES, LISTINGS } from "@/lib/data";
import {
  Btn,
  Chip,
  Icon,
  NativeSelect,
  Segmented,
  type L,
} from "@/components/ui";
import FiltersPanel from "./FiltersPanel";
import ListingsResults from "./ListingsResults";
import { numBn, type Cond, type Sort, type View } from "./shared";

export default function ListingsClient() {
  const x = useT2();
  const lang = useLang();
  const params = useSearchParams();

  const [typed, setTyped] = useState<string | null>(null);
  const query = (typed ?? params.get("q") ?? "").trim().toLowerCase();
  const [category, setCategory] = useState(
    () => params.get("category") ?? "all",
  );
  const [conditions, setConditions] = useState<Cond[]>([]);
  const [maxPrice, setMaxPrice] = useState(1200);
  const [area, setArea] = useState("all");
  const [nearby, setNearby] = useState(false);
  const [sort, setSort] = useState<Sort>("newest");
  const [view, setView] = useState<View>("grid");
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);

  const toggleCondition = (c: Cond) =>
    setConditions((prev) =>
      prev.includes(c) ? prev.filter((v) => v !== c) : [...prev, c],
    );

  const clearFilters = () => {
    setConditions([]);
    setMaxPrice(1200);
    setArea("all");
    setNearby(false);
    setCategory("all");
  };

  const catLabel = CATEGORIES.find((c) => c.key === category)?.label[1];

  const NEARBY: Record<string, string[]> = {
    Kachijhuli: ["Ganginarpar", "Charpara"],
    "BAU Campus": ["Maskanda", "Medical College"],
    "Town Hall": ["Maskanda", "Kachijhuli"],
  };

  let results: L[] = LISTINGS.filter((l) => {
    if (category !== "all" && l.cat[1] !== catLabel) return false;
    if (conditions.length && !conditions.includes(l.c)) return false;
    if (l.p > maxPrice) return false;
    if (area !== "all") {
      const allowed = [area, ...(nearby ? (NEARBY[area] ?? []) : [])];
      if (!allowed.includes(l.area[1])) return false;
    }
    if (query) {
      const hay = `${l.t} ${l.a} ${l.cat[0]} ${l.cat[1]} ${l.area[0]} ${l.area[1]}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  results = [...results].sort((a, b) => {
    if (sort === "price-asc") return a.p - b.p;
    if (sort === "price-desc") return b.p - a.p;
    return 0;
  });

  const perPage = 8;
  const pages = Math.max(1, Math.ceil(results.length / perPage));
  const current = Math.min(page, pages);
  const visible = results.slice((current - 1) * perPage, current * perPage);

  const activeFilterCount =
    conditions.length +
    (maxPrice < 1200 ? 1 : 0) +
    (area !== "all" ? 1 : 0) +
    (nearby ? 1 : 0);

  const filters = (
    <FiltersPanel
      conditions={conditions}
      toggleCondition={toggleCondition}
      maxPrice={maxPrice}
      setMaxPrice={setMaxPrice}
      area={area}
      setArea={setArea}
      nearby={nearby}
      setNearby={setNearby}
      onClear={clearFilters}
    />
  );

  return (
    <div className="container">
      <div className="flex">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-line bg-surface">
        <div className="sticky top-16 p-5 h-[calc(100vh-4rem)] overflow-y-auto">
          {filters}
        </div>
      </aside>

      <section className="flex-1 min-w-0">
        <div className="py-4 md:py-6 lg:pl-6 xl:pl-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-serif font-bold text-[24px] md:text-[28px] leading-tight">
                {x("কাচিঝুলি ও কাছাকাছি বই", "Books near Kachijhuli")}
              </h1>
              <div className="text-[14px] text-muted">
                {lang === "bn" ? numBn(results.length) : results.length}{" "}
                {x("টি বিজ্ঞাপন", "listings")} ·{" "}
                {x(
                  "এই সপ্তাহে ৩/৫টি পোস্ট বাকি",
                  "3/5 posts left this week",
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
                onChange={(v) => setSort(v as Sort)}
                className="w-40"
                options={[
                  { value: "newest", label: x("নতুন আগে", "Newest") },
                  { value: "price-asc", label: x("দাম: কম থেকে বেশি", "Price: low to high") },
                  { value: "price-desc", label: x("দাম: বেশি থেকে কম", "Price: high to low") },
                ]}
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

          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => (
              <Chip
                key={c.key}
                on={category === c.key}
                onClick={() => {
                  setCategory(c.key);
                  setPage(1);
                }}
              >
                {x(c.label[0], c.label[1])}
              </Chip>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-[13px] border border-line bg-surface cursor-pointer"
            >
              <Icon n="SlidersHorizontal" s={14} />
              {x("ফিল্টার", "Filter")}
              {activeFilterCount > 0 && (
                <span className="ml-0.5 text-accent font-semibold">
                  ({lang === "bn" ? numBn(activeFilterCount) : activeFilterCount})
                </span>
              )}
            </button>
            <div className="lg:hidden w-36">
              <NativeSelect
                ariaLabel={x("সাজান", "Sort")}
                value={sort}
                onChange={(v) => setSort(v as Sort)}
                options={[
                  { value: "newest", label: x("নতুন আগে", "Newest") },
                  { value: "price-asc", label: x("দাম: কম", "Price: low") },
                  { value: "price-desc", label: x("দাম: বেশি", "Price: high") },
                ]}
              />
            </div>
            <button
              type="button"
              onClick={() => setView(view === "grid" ? "list" : "grid")}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-[13px] border border-line bg-surface cursor-pointer"
            >
              <Icon n={view === "grid" ? "List" : "Grid"} s={14} />
              {view === "grid" ? x("লিস্ট", "List") : x("গ্রিড", "Grid")}
            </button>
            <span className="ml-auto text-[12px] text-muted hidden sm:inline">
              {x("+২ কাছাকাছি এলাকা", "+2 nearby areas")}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2 text-[13px] bg-surface2 rounded-lg px-3 py-2">
            <Icon n="PenLine" s={16} />
            {x(
              "এই সপ্তাহে ৩/৫টি পোস্ট বাকি",
              "3/5 posts left this week",
            )}
          </div>

          <ListingsResults
            visible={visible}
            view={view}
            pages={pages}
            current={current}
            total={results.length}
            perPage={perPage}
            onPage={setPage}
            onClear={clearFilters}
          />
        </div>
      </section>

      {filterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setFilterOpen(false)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="absolute bottom-0 inset-x-0 bg-surface rounded-t-2xl max-h-[85vh] overflow-y-auto p-5 pb-6">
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