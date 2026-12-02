"use client";

import type { ReactNode } from "react";
import { Badge } from "./badges";

export const Frame = ({
  w,
  h,
  children,
  label,
}: {
  w: number;
  h: number;
  children: ReactNode;
  label?: string;
}) => (
  <figure className="shrink-0">
    <figcaption className="text-[12px] text-muted mb-1.5 font-mono">
      {label} · {w}×{h}
    </figcaption>
    <div
      style={{ width: w, height: h }}
      className="bg-bg text-ink border border-line rounded-lg overflow-hidden flex flex-col relative"
    >
      {children}
    </div>
  </figure>
);

export const Sec = ({
  id,
  title,
  sub,
  children,
  tag,
}: {
  id?: string;
  title: string;
  sub?: string;
  children: ReactNode;
  tag?: string;
}) => (
  <section id={id} className="mb-12">
    <div className="flex items-baseline gap-3 border-b border-ink/80 pb-2 mb-5">
      <h2 className="font-serif font-bold text-[24px]">{title}</h2>
      {sub && <span className="text-muted text-[14px]">{sub}</span>}
      {tag && (
        <span className="ml-auto">
          <Badge t="warn" icon="EyeOff">
            {tag}
          </Badge>
        </span>
      )}
    </div>
    {children}
  </section>
);
