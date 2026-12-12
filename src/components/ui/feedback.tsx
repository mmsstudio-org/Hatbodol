"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cx } from "./base";

export function Banner({
  t = "warn",
  icon,
  title,
  children,
}: {
  t?: "warn" | "bad" | "info" | "ok";
  icon?: string;
  title?: string;
  children?: ReactNode;
}) {
  const m = {
    warn: ["bg-warn-s border-warn/40 text-ink", "TriangleAlert", "text-warn"],
    bad: ["bg-bad-s border-bad/40 text-ink", "OctagonAlert", "text-bad"],
    info: ["bg-info-s border-info/40 text-ink", "Info", "text-info"],
    ok: ["bg-accent-s border-accent/30 text-ink", "CircleCheck", "text-accent"],
  }[t];
  return (
    <div
      className={cx("flex gap-3 p-3 rounded-lg border text-[14px]", m[0])}
      role="alert"
    >
      <Icon n={icon || m[1]} c={cx("shrink-0 mt-0.5", m[2])} />
      <div>
        {title && <div className="font-semibold">{title}</div>}
        <div className="leading-snug">{children}</div>
      </div>
    </div>
  );
}

export const Modal = ({
  title,
  children,
  foot,
  w = "max-w-md",
}: {
  title: string;
  children: ReactNode;
  foot?: ReactNode;
  w?: string;
}) => (
  // Fixed header + fixed footer, only the body scrolls (fix batch
  // 5 addition): the card never grows past the viewport, so at
  // small heights the title and action buttons stay visible and
  // the middle scrolls internally instead of the whole window.
  <div
    className={cx(
      "w-full bg-surface border border-line rounded-xl shadow-xl",
      "flex flex-col max-h-[calc(100dvh-2rem)]",
      w,
    )}
  >
    <div className="flex items-center justify-between px-5 h-14 border-b border-line shrink-0">
      <h3 className="font-serif font-bold text-[17px]">{title}</h3>
      <Icon n="X" c="text-muted" />
    </div>
    <div className="p-5 grid gap-4 overflow-y-auto min-h-0">{children}</div>
    {foot && (
      <div className="flex justify-end gap-2 px-5 py-3 border-t border-line shrink-0">
        {foot}
      </div>
    )}
  </div>
);

export const Sheet = ({
  title,
  children,
  foot,
}: {
  title: string;
  children: ReactNode;
  foot?: ReactNode;
}) => (
  <div className="w-full bg-surface border border-line rounded-t-2xl shadow-xl">
    <div className="w-10 h-1 rounded-full bg-line mx-auto mt-2" />
    <div className="flex items-center justify-between px-4 h-12">
      <h3 className="font-serif font-bold text-[17px]">{title}</h3>
      <Icon n="X" c="text-muted" />
    </div>
    <div className="px-4 pb-4 grid gap-3">{children}</div>
    {foot && <div className="px-4 py-3 border-t border-line">{foot}</div>}
  </div>
);

export const Empty = ({
  icon = "BookOpen",
  title,
  text,
  action,
}: {
  icon?: string;
  title: string;
  text: string;
  action?: ReactNode;
}) => (
  <div className="border border-dashed border-line rounded-lg p-8 text-center grid gap-2 justify-items-center bg-surface">
    <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
      <Icon n={icon} s={24} />
    </span>
    <div className="font-serif font-bold text-[17px]">{title}</div>
    <p className="text-[14px] text-muted max-w-xs">{text}</p>
    {action}
  </div>
);

export const Skeleton = ({ card }: { card?: boolean }) =>
  card ? (
    <div className="bg-surface border border-line rounded-lg overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-surface2" />
      <div className="p-3 grid gap-2">
        <div className="h-4 bg-surface2 rounded w-4/5" />
        <div className="h-3 bg-surface2 rounded w-1/2" />
        <div className="h-5 bg-surface2 rounded w-1/3" />
      </div>
    </div>
  ) : (
    <div className="grid gap-2 animate-pulse">
      <div className="h-4 bg-surface2 rounded" />
      <div className="h-4 bg-surface2 rounded w-3/4" />
    </div>
  );
