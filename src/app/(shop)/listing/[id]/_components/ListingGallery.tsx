"use client";

import { Book, Icon, P, type Listing } from "@/components/ui";
import { useT2 } from "@/lib/i18n";

export default function ListingGallery({
  d,
  slide,
  setSlide,
  fav,
  onToggleFav,
}: {
  d: Listing;
  slide: number;
  setSlide: (i: number) => void;
  fav: boolean;
  onToggleFav: () => void;
}) {
  const x = useT2();

  return (
    <div className="grid gap-3">
      <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-line">
        <Book title={d.t} i={slide} />
        <button
          type="button"
          aria-label={x("পছন্দ", "Favourite")}
          onClick={onToggleFav}
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-surface/90 border border-line grid place-items-center cursor-pointer"
        >
          <Icon n="Heart" s={18} c={fav ? "fill-bad text-bad" : ""} />
        </button>
        <span className="absolute bottom-3 right-3 text-[12px] bg-ink text-bg px-2 rounded-full">
          <P v={slide + 1} />/<P v={4} />
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => setSlide(i)}
            className={`aspect-[4/3] rounded-lg overflow-hidden border cursor-pointer ${
              slide === i ? "border-accent border-2" : "border-line"
            }`}
          >
            <Book title="" i={i} small />
          </button>
        ))}
      </div>
      <div className="bg-surface border border-line rounded-lg p-4 hidden lg:block">
        <h3 className="font-semibold mb-1">{x("বিবরণ", "Description")}</h3>
        <p className="text-[15px] text-muted">{x(d.desc[0], d.desc[1])}</p>
      </div>
    </div>
  );
}
