// HatBodol — shared list page for a Phase 4 future module.
// One client component serves all five module lists (mess seats,
// household items, mess-leaving bundle, giveaway, book swap): it
// fetches GET /api/listings?module=<flag key> with search, area and
// sort filters, and renders the shared ListingCard grid with the
// shared Pagination. The page itself stays behind a ModuleGate, so
// a module whose flag is OFF never renders this at all. Mess seats
// get a gender filter (ছেলে / মেয়ে); the gender tag is mandatory
// on every seat listing, enforced server-side at create time.

"use client";

import { useEffect, useState } from "react";
import { useT2, useLang } from "@/lib/i18n";
import { Btn, Chip, Icon, NativeSelect, Segmented } from "@/components/ui";
import { cardToL, type ApiListingCard } from "@/lib/shop";
import ListingsResults from "@/app/(shop)/listings/_components/ListingsResults";
import { numBn, type Sort, type View } from "@/app/(shop)/listings/_components/shared";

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
  const [items, setItems] = useState<ApiListingCard[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [areas, setAreas] = useState<AreaOpt[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 400);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/areas")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        setAreas(d.areas as AreaOpt[]);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const sp = new URLSearchParams({
      module: moduleKey,
      page: String(page),
      sort: sort === "price-asc" ? "price_asc" : sort === "price-desc" ? "price_desc" : "newest",
    });
    if (debouncedQ) sp.set("q", debouncedQ);
    if (area !== "all") sp.set("area", area);
    fetch(`/api/listings?${sp.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as FeedResponse;
        setItems(data.items);
        setTotal(data.total);
        setTotalPages(Math.max(1, data.totalPages));
        setLoading(false);
        setLoadError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
        setTotal(0);
        setTotalPages(1);
        setLoading(false);
        setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQ, area, sort, page, moduleKey]);

  const visible = items
    .filter((c) => gender === "all" || c.gender === gender)
    .map(cardToL);

  const clearFilters = () => {
    setLoading(true);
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
            {loading
              ? x("লোড হচ্ছে", "Loading")
              : `${lang === "bn" ? numBn(total) : total} ${x("টি বিজ্ঞাপন", "listings")}`}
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
              setLoading(true);
              setPage(1);
              setSort(v as Sort);
            }}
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

      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
        <NativeSelect
          ariaLabel={x("এলাকা", "Area")}
          value={area}
          onChange={(v) => {
            setLoading(true);
            setPage(1);
            setArea(v);
          }}
          className="w-44"
          options={[
            { value: "all", label: x("সব এলাকা", "All areas") },
            ...areas.map((a) => ({
              value: a.slug,
              label: x(a.nameBn, a.nameEn),
            })),
          ]}
        />
        {moduleKey === "mess_seats" && (
          <>
            <Chip on={gender === "all"} onClick={() => setGender("all")}>
              {x("সব", "All")}
            </Chip>
            <Chip on={gender === "MALE"} onClick={() => setGender("MALE")}>
              {x("ছেলেদের মেস", "Boys mess")}
            </Chip>
            <Chip on={gender === "FEMALE"} onClick={() => setGender("FEMALE")}>
              {x("মেয়েদের মেস", "Girls mess")}
            </Chip>
          </>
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
              setLoading(true);
              setPage(1);
            }}
          >
            {x("আবার চেষ্টা", "Retry")}
          </Btn>
        </div>
      ) : (
        <ListingsResults
          visible={visible}
          view={view}
          pages={totalPages}
          current={page}
          total={total}
          perPage={8}
          onPage={(p) => {
            setLoading(true);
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
