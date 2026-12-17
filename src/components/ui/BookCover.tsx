// HatBadal — generated book cover.
// Used whenever a listing has no uploaded photo (and in the post-flow
// preview). Flat tinted cover with the book title in serif, a spine
// strip and a thin rule: the design-system look, no gradients, no
// stock imagery. The palette is picked deterministically from the
// title so the same book always gets the same cover. An uploaded
// photo ALWAYS wins over this cover; callers render the photo when
// one exists and fall back to <BookCover> only when there is none.

"use client";

import { cx } from "./base";
import { Icon } from "@/components/icons";
import { useLang } from "@/lib/i18n";
import FramedImage, { ImageFrame } from "@/components/FramedImage";

const COVERS: [string, string][] = [
  ["#2E5E4E", "#E8D9A8"],
  ["#8A3B2A", "#F2E3C6"],
  ["#2F4B6E", "#EADFC0"],
  ["#6B5A2A", "#F4ECD0"],
  ["#3B2F44", "#E6D8C3"],
];

function coverIndex(title: string): number {
  let h = 0;
  for (let i = 0; i < title.length; i++) {
    h = (h * 31 + title.charCodeAt(i)) % 997;
  }
  return h % COVERS.length;
}

export function BookCover({
  title,
  author,
  small,
}: {
  title: string;
  author?: string;
  small?: boolean;
}) {
  const [bg, fg] = COVERS[coverIndex(title || "book")];
  return (
    <div
      className="w-full h-full relative overflow-hidden"
      style={{ background: `color-mix(in srgb, ${bg} 18%, #D9CFB8)` }}
      aria-label={title}
    >
      <div className="absolute inset-0 grid place-items-center">
        <div
          className="relative h-[88%] aspect-[4/5] rounded-[2px] flex"
          style={{ background: bg, boxShadow: "3px 3px 0 rgba(0,0,0,.18)" }}
        >
          <div
            className="w-[10%] h-full"
            style={{ background: "rgba(0,0,0,.25)" }}
          />
          <div
            className="flex-1 p-[8%] flex flex-col justify-between min-w-0"
            style={{ color: fg }}
          >
            <div
              className={cx(
                "font-serif font-bold leading-tight line-clamp-4",
                small ? "text-[8px]" : "text-[12px]",
              )}
            >
              {title}
            </div>
            <div className="grid gap-1">
              {author && !small && (
                <div className="text-[9px] opacity-80 leading-tight line-clamp-1">
                  {author}
                </div>
              )}
              <div
                className="h-px w-1/2"
                style={{ background: fg, opacity: 0.6 }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Module-appropriate generated cover for listings without a
 *  photo. Book modules (books, new books, free books, book swap)
 *  keep the book cover; non-book modules get a flat tinted panel
 *  with their own icon and label, never book imagery. An uploaded
 *  photo always wins: callers render the photo when one exists. */
const MODULE_COVERS: Record<
  string,
  { icon: string; labelBn: string; labelEn: string; bg: string; fg: string }
> = {
  mess_seats: {
    icon: "BedDouble",
    labelBn: "মেস সিট",
    labelEn: "Mess seat",
    bg: "#2E5E4E",
    fg: "#E8D9A8",
  },
  household_items: {
    icon: "Armchair",
    labelBn: "গৃহস্থালি",
    labelEn: "Household",
    bg: "#8A3B2A",
    fg: "#F2E3C6",
  },
  mess_leaving_bundle: {
    icon: "Package",
    labelBn: "মেস ছাড়ছি",
    labelEn: "Mess leaving bundle",
    bg: "#2F4B6E",
    fg: "#EADFC0",
  },
  mess_leaving: {
    icon: "Package",
    labelBn: "মেস ছাড়ছি",
    labelEn: "Mess leaving bundle",
    bg: "#2F4B6E",
    fg: "#EADFC0",
  },
  giveaway: {
    icon: "Gift",
    labelBn: "ফ্রি বই",
    labelEn: "Free book",
    bg: "#6B5A2A",
    fg: "#F4ECD0",
  },
  book_swap: {
    icon: "ArrowLeftRight",
    labelBn: "বই অদলবদল",
    labelEn: "Book swap",
    bg: "#3B2F44",
    fg: "#E6D8C3",
  },
  new_books: {
    icon: "BookPlus",
    labelBn: "নতুন বই",
    labelEn: "New book",
    bg: "#2E5E4E",
    fg: "#E8D9A8",
  },
};

export function ModuleCover({
  module,
  title,
  author,
  small,
}: {
  module?: string | null;
  title: string;
  author?: string;
  small?: boolean;
}) {
  const lang = useLang();
  const key = (module ?? "books").toLowerCase();
  const meta = MODULE_COVERS[key];
  // Books and unknown modules keep the generated book cover.
  if (!meta || key === "books") {
    return <BookCover title={title} author={author} small={small} />;
  }
  const bookLike = key === "giveaway" || key === "book_swap" || key === "new_books";
  if (bookLike) {
    return (
      <div className="relative w-full h-full">
        <BookCover title={title} author={author} small={small} />
        <span
          className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
          style={{ background: meta.bg, color: meta.fg }}
        >
          <Icon n={meta.icon} s={11} />
          {lang === "bn" ? meta.labelBn : meta.labelEn}
        </span>
      </div>
    );
  }
  return (
    <div
      className="w-full h-full relative overflow-hidden grid place-items-center p-[8%]"
      style={{ background: `color-mix(in srgb, ${meta.bg} 22%, #D9CFB8)` }}
      aria-label={title}
    >
      <div
        className="grid justify-items-center gap-1.5 text-center rounded-lg px-3 py-2.5 w-full"
        style={{ background: meta.bg, color: meta.fg }}
      >
        <Icon n={meta.icon} s={small ? 18 : 30} />
        <span
          className={cx(
            "text-[10px] font-bold uppercase tracking-wide opacity-85",
            small && "hidden",
          )}
        >
          {lang === "bn" ? meta.labelBn : meta.labelEn}
        </span>
        <span
          className={cx(
            "font-serif font-bold leading-tight line-clamp-3",
            small ? "text-[9px]" : "text-[13px]",
          )}
        >
          {title}
        </span>
      </div>
    </div>
  );
}

/**
 * Listing thumbnail with one priority rule everywhere: the first
 * uploaded photo always wins, and the generated module cover shows
 * only when the listing has no uploaded photo at all. Admin
 * listings, review, reports and user posts all render through
 * this so the rule cannot drift per page again. The frame is
 * always 16:9 (aspect-video, object-contain, never cropped);
 * className sets the width only, never a fixed height.
 */
export function ListingThumb({
  coverUrl,
  module,
  title,
  author,
  className = "w-16",
}: {
  coverUrl?: string | null;
  module?: string | null;
  title: string;
  author?: string | null;
  className?: string;
}) {
  const src = coverUrl?.trim() ? coverUrl.trim() : null;
  return (
    <div className={`${className} shrink-0`}>
      {src ? (
        <FramedImage src={src} alt={title} sizes="160px" className="rounded" />
      ) : (
        <ImageFrame className="rounded">
          <ModuleCover module={module} title={title} author={author ?? undefined} small />
        </ImageFrame>
      )}
    </div>
  );
}
