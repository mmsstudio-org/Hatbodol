// HatBodol — listing gallery. Uploaded photos win; with no photos
// the generated cover is shown instead.

"use client";

import { BookCover, Icon, P } from "@/components/ui";
import { useT2 } from "@/lib/i18n";
import OptimizedImage from "@/components/OptimizedImage";

export default function ListingGallery({
  title,
  author,
  images,
  slide,
  setSlide,
  fav,
  onToggleFav,
  description,
}: {
  title: string;
  author: string;
  images: { url: string; source: string }[];
  slide: number;
  setSlide: (i: number) => void;
  fav: boolean;
  onToggleFav: () => void;
  description: string;
}) {
  const x = useT2();
  const count = Math.max(1, images.length);
  const current = Math.min(slide, count - 1);

  return (
    <div className="grid gap-3">
      <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-line">
        {images.length > 0 ? (
          <OptimizedImage
            src={images[current].url}
            alt={title}
            sizes="(max-width: 1024px) 100vw, 800px"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <BookCover title={title} author={author} />
        )}
        <button
          type="button"
          aria-label={x("পছন্দ", "Favourite")}
          onClick={onToggleFav}
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-surface/90 border border-line grid place-items-center cursor-pointer"
        >
          <Icon n="Heart" s={18} c={fav ? "fill-bad text-bad" : ""} />
        </button>
        <span className="absolute bottom-3 right-3 text-[12px] bg-ink text-bg px-2 rounded-full">
          <P v={current + 1} />/<P v={count} />
        </span>
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setSlide(i)}
              className={`relative aspect-[4/3] rounded-lg overflow-hidden border cursor-pointer ${
                current === i ? "border-accent border-2" : "border-line"
              }`}
            >
              <OptimizedImage
                src={img.url}
                alt=""
                sizes="200px"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
      <div className="bg-surface border border-line rounded-lg p-4 hidden lg:block">
        <h3 className="font-semibold mb-1">{x("বিবরণ", "Description")}</h3>
        <p className="text-[15px] text-muted">{description}</p>
      </div>
    </div>
  );
}
