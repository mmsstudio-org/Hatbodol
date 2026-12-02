"use client";

import { useT2, useLang } from "@/lib/i18n";
import { Banner, Btn, Icon, ListingCard, type L } from "@/components/ui";
import { numBn, type View } from "./shared";

export default function ListingsResults({
  visible,
  view,
  pages,
  current,
  onPage,
  onClear,
}: {
  visible: L[];
  view: View;
  pages: number;
  current: number;
  onPage: (p: number) => void;
  onClear: () => void;
}) {
  const x = useT2();
  const lang = useLang();

  return (
    <>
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
          <Btn size="sm" v="secondary" onClick={onClear}>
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
              onClick={() => onPage(current - 1)}
              className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 disabled:opacity-40 cursor-pointer"
            >
              <Icon n="ChevronLeft" s={18} />
            </button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPage(p)}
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
              onClick={() => onPage(current + 1)}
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
    </>
  );
}
