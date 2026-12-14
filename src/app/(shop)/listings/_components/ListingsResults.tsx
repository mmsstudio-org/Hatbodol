"use client";

import { useT2 } from "@/lib/i18n";
import {
  Banner,
  Btn,
  Icon,
  ListingCard,
  Pagination,
  SkeletonCardGrid,
  type L,
} from "@/components/ui";
import { type View } from "./shared";

export default function ListingsResults({
  loading = false,
  visible,
  view,
  pages,
  current,
  total,
  perPage,
  onPage,
  onClear,
  /** Phase 4: detail route prefix, default "/listing". Module
   *  lists pass their own route, e.g. "/mess-seats". */
  hrefBase = "/listing",
  /** Phase 4: override the safe-dealing banner text for a module. */
  bannerText,
}: {
  loading?: boolean;
  visible: L[];
  view: View;
  pages: number;
  current: number;
  total: number;
  perPage: number;
  onPage: (p: number) => void;
  onClear: () => void;
  hrefBase?: string;
  bannerText?: [string, string];
}) {
  const x = useT2();

  return (
    <>
      {loading ? (
        view === "grid" ? (
          <SkeletonCardGrid
            cards={8}
            label={x("বিজ্ঞাপন লোড হচ্ছে", "Loading listings")}
            className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4"
          />
        ) : (
          <SkeletonCardGrid
            cards={6}
            label={x("বিজ্ঞাপন লোড হচ্ছে", "Loading listings")}
            className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          />
        )
      ) : visible.length === 0 ? (
        <div className="mt-6 border border-dashed border-line rounded-lg p-8 text-center grid gap-2 justify-items-center bg-surface">
          <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
            <Icon n="SearchX" s={24} />
          </span>
          <div className="font-serif font-bold text-[17px]">
            {x("কিছু পাওয়া যায়নি", "Nothing found")}
          </div>
          <p className="text-[14px] text-muted sm:w-2/3">
            {x(
              "ফিল্টার কমিয়ে বা অন্য এলাকা বেছে দেখুন।",
              "Try fewer filters or choose another area.",
            )}
          </p>
          <Btn size="sm" v="secondary" onClick={onClear}>
            {x("ফিল্টার মুছুন", "Clear filters")}
          </Btn>
        </div>
      ) : (
        <div
          className={
            view === "grid"
              ? "mt-4 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4"
              : "mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          }
        >
          {visible.map((l) => (
            <ListingCard
              key={l.id}
              d={l}
              list={view === "list"}
              fav={l.id === "class-9-math"}
              href={`${hrefBase}/${l.slug ?? l.id}`}
              status={l.status !== "active" ? l.status : undefined}
            />
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="mt-6 flex justify-center">
          <Pagination
            page={current}
            totalPages={pages}
            total={total}
            perPage={perPage}
            onChange={onPage}
          />
        </div>
      )}

      <div className="mt-6 w-full [&>div]:w-full">
        <Banner t="ok" title={x("নিরাপদ লেনদেন", "Safe dealing")}>
          {bannerText
            ? x(bannerText[0], bannerText[1])
            : x(
                "জনসমাগমের জায়গায় দেখা করুন, বই দেখে নগদে দিন।",
                "Meet in public and pay cash after inspecting the book.",
              )}
        </Banner>
      </div>
    </>
  );
}
