"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useT2, useLang, type Bi } from "@/lib/i18n";
import { AREAS, CATEGORIES, LISTINGS } from "@/lib/data";
import {
  Banner,
  Btn,
  Chip,
  Icon,
  ListingCard,
  NativeSelect,
  Segmented,
  Switch,
  type L,
} from "@/components/ui";

type Cond = "new" | "good" | "fair";
type Sort = "newest" | "price-asc" | "price-desc";
type View = "grid" | "list";

const COND_LABEL: Record<Cond, Bi> = {
  new: ["নতুনের মতো", "Like new"],
  good: ["ভালো", "Good"],
  fair: ["মোটামুটি", "Fair"],
};

function FiltersPanel({
  conditions,
  toggleCondition,
  maxPrice,
  setMaxPrice,
  area,
  setArea,
  nearby,
  setNearby,
  onClear,
}: {
  conditions: Cond[];
  toggleCondition: (c: Cond) => void;
  maxPrice: number;
  setMaxPrice: (n: number) => void;
  area: string;
  setArea: (a: string) => void;
  nearby: boolean;
  setNearby: (b: boolean) => void;
  onClear: () => void;
}) {
  const x = useT2();
  const l = useLang();
  const bi = (b: Bi) => x(b[0], b[1]);
  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <div className="font-semibold">{x("ফিল্টার", "Filters")}</div>
        <button
          type="button"
          onClick={onClear}
          className="text-[13px] text-accent cursor-pointer"
        >
          {x("সব মুছুন", "Clear all")}
        </button>
      </div>

      <div>
        <div className="text-[13px] font-medium mb-2">
          {x("অবস্থা", "Condition")}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(Object.keys(COND_LABEL) as Cond[]).map((c) => (
            <Chip
              key={c}
              on={conditions.includes(c)}
              onClick={() => toggleCondition(c)}
            >
              {bi(COND_LABEL[c])}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-[13px] font-medium mb-2">
          <span>{x("সর্বোচ্চ দাম", "Max price")}</span>
          <span className="font-serif font-bold text-[15px]">
            ৳{l === "bn" ? numBn(maxPrice) : maxPrice}
          </span>
        </div>
        <input
          type="range"
          min={100}
          max={1200}
          step={50}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[var(--accent)]"
        />
      </div>

      <div>
        <div className="text-[13px] font-medium mb-2">{x("এলাকা", "Area")}</div>
        <div className="flex gap-1.5 flex-wrap">
          <Chip on={area === "all"} onClick={() => setArea("all")}>
            {x("সব এলাকা", "All areas")}
          </Chip>
          {AREAS.map((a) => (
            <Chip
              key={a[1]}
              on={area === a[1]}
              onClick={() => setArea(a[1])}
            >
              {bi(a)}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <div className="text-[14px] font-medium">
            {x("কাছাকাছি এলাকা", "Nearby areas")}
          </div>
          <div className="text-[12px] text-muted">
            {x("গাঙ্গিনারপাড়, চরপাড়া", "Ganginarpar, Charpara")}
          </div>
        </div>
        <Switch on={nearby} onChange={setNearby} />
      </div>
    </div>
  );
}

const numBn = (n: number) =>
  String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);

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

          {visible.length === 0 ? (
            <div className="mt-6 border border-dashed border-line rounded-lg p-8 text-center grid gap-2 justify-items-center bg-surface">
              <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
                <Icon n="SearchX" s={24} />
              </span>
              <div className="font-serif font-bold text-[17px]">
                {x("কিছু পাওয়া যায়নি", "Nothing found")}
              </div>
              <p className="text-[14px] text-muted max-w-sm">
                {x(
                  "ফিল্টার কমিয়ে বা অন্য এলাকা বেছে দেখুন।",
                  "Try fewer filters or choose another area.",
                )}
              </p>
              <Btn size="sm" v="secondary" onClick={clearFilters}>
                {x("ফিল্টার মুছুন", "Clear filters")}
              </Btn>
            </div>
          ) : (
            <div
              className={
                view === "grid"
                  ? "mt-4 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4"
                  : "mt-4 grid gap-3"
              }
            >
              {visible.map((l) => (
                <ListingCard
                  key={l.id}
                  d={l}
                  list={view === "list"}
                  fav={l.id === "class-9-math"}
                  href={`/listing/${l.id}`}
                  status={l.status !== "active" ? l.status : undefined}
                />
              ))}
            </div>
          )}

          {pages > 1 && (
            <div className="mt-6 flex justify-center">
              <nav className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={x("আগের", "Previous")}
                  disabled={current === 1}
                  onClick={() => setPage(current - 1)}
                  className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 disabled:opacity-40 cursor-pointer"
                >
                  <Icon n="ChevronLeft" s={18} />
                </button>
                {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`w-9 h-9 rounded-[6px] text-[14px] cursor-pointer ${
                      p === current
                        ? "bg-accent text-accent-c"
                        : "hover:bg-surface2"
                    }`}
                  >
                    {lang === "bn" ? numBn(p) : p}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label={x("পরের", "Next")}
                  disabled={current === pages}
                  onClick={() => setPage(current + 1)}
                  className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 disabled:opacity-40 cursor-pointer"
                >
                  <Icon n="ChevronRight" s={18} />
                </button>
              </nav>
            </div>
          )}

          <div className="mt-8">
            <Banner t="ok" title={x("নিরাপদ লেনদেন", "Safe dealing")}>
              {x(
                "জনসমাগমের জায়গায় দেখা করুন, বই দেখে নগদে দিন।",
                "Meet in public and pay cash after inspecting the book.",
              )}
            </Banner>
          </div>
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