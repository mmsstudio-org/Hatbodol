"use client";

import { cx } from "./base";

/* ---------- Book cover placeholder ---------- */
const COVERS = [
  ["#2E5E4E", "#E8D9A8"],
  ["#8A3B2A", "#F2E3C6"],
  ["#2F4B6E", "#EADFC0"],
  ["#6B5A2A", "#F4ECD0"],
  ["#3B2F44", "#E6D8C3"],
];

export function Book({
  title,
  i = 0,
  small,
}: {
  title: string;
  i?: number;
  small?: boolean;
}) {
  const [bg, fg] = COVERS[i % 5];
  return (
    <div
      className="w-full h-full relative overflow-hidden"
      style={{ background: `color-mix(in srgb, ${bg} 18%, #D9CFB8)` }}
    >
      <div className="absolute inset-0 grid place-items-center">
        <div
          className="relative h-[78%] aspect-[3/4] rounded-[2px] flex"
          style={{ background: bg, boxShadow: "3px 3px 0 rgba(0,0,0,.18)" }}
        >
          <div
            className="w-[10%] h-full"
            style={{ background: "rgba(0,0,0,.25)" }}
          />
          <div
            className="flex-1 p-[8%] flex flex-col justify-between"
            style={{ color: fg }}
          >
            <div
              className={cx(
                "font-serif font-bold leading-tight",
                small ? "text-[8px]" : "text-[12px]",
              )}
            >
              {title}
            </div>
            <div
              className="h-px w-1/2"
              style={{ background: fg, opacity: 0.6 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
