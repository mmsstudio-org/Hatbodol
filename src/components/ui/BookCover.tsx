// HatBodol — generated book cover.
// Used whenever a listing has no uploaded photo (and in the post-flow
// preview). Flat tinted cover with the book title in serif, a spine
// strip and a thin rule: the design-system look, no gradients, no
// stock imagery. The palette is picked deterministically from the
// title so the same book always gets the same cover. An uploaded
// photo ALWAYS wins over this cover; callers render the photo when
// one exists and fall back to <BookCover> only when there is none.

"use client";

import { cx } from "./base";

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
