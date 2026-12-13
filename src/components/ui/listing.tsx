"use client";

import Link from "next/link";
import { useState } from "react";
import { useLang, useT2, useBi, num } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { cx, P } from "./base";
import { Badge, Cond, Status } from "./badges";
import { BookCover } from "./BookCover";
import { Chip } from "./choice";
import type { L } from "./types";
import OptimizedImage from "@/components/OptimizedImage";
import { trackEvent } from "@/lib/analytics";

export const Price = ({
  p,
  o,
  big,
}: {
  p: number;
  o?: number;
  big?: boolean;
}) => {
  const l = useLang();
  const pct = o ? Math.round((1 - p / o) * 100) : 0;
  return (
    <div className="flex items-baseline gap-2 flex-wrap">
      <span
        className={cx(
          "font-serif font-bold",
          big ? "text-[28px]" : "text-[18px]",
        )}
      >
        <span className="font-sans">৳</span>
        <P v={p} />
      </span>
      {o && (
        <>
          <s className="text-[14px] text-muted">
            <span className="font-sans">৳</span>
            <P v={o} />
          </s>
          <Badge t="ok">
            {l === "bn" ? `${num(pct, l)}% কম` : `${pct}% off`}
          </Badge>
        </>
      )}
    </div>
  );
};

export function ListingCard({
  d,
  list,
  status,
  fav: initialFav,
  href,
  hidePrice,
}: {
  d: L;
  list?: boolean;
  status?: string;
  fav?: boolean;
  href?: string;
  /** Home hero only (Batch 2 Step 8): the hero books show no price. */
  hidePrice?: boolean;
}) {
  const x = useT2();
  const bi = useBi();
  const [fav, setFav] = useState(!!initialFav);
  const selectItem = () => {
    if (!href) return;
    trackEvent("select_item", {
      item_id: d.id,
      module: d.module ?? "books",
      category: d.categoryKey ?? "unknown",
      area_slug: d.areaSlug ?? "unknown",
      price: d.p,
      currency: "BDT",
    });
  };
  const title = (
    <h3 className="text-[15px] font-semibold leading-snug line-clamp-2">
      {d.t}
    </h3>
  );
  return (
    <article
      className={cx(
        "bg-surface border border-line rounded-lg overflow-hidden flex transition-shadow hover:shadow-sm",
        list ? "flex-row" : "flex-col",
      )}
    >
      <div
        className={cx(
          "relative aspect-[4/3] shrink-0",
          list ? "w-32" : "w-full",
        )}
      >
        {href ? (
          <Link href={href} onClick={selectItem} className="block w-full h-full">
            {d.coverUrl ? (
              <OptimizedImage
                src={d.coverUrl}
                alt={d.t}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px"
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <BookCover title={d.t} author={d.a} small={list} />
            )}
          </Link>
        ) : d.coverUrl ? (
          <OptimizedImage
            src={d.coverUrl}
            alt={d.t}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <BookCover title={d.t} author={d.a} small={list} />
        )}
        <button
          type="button"
          aria-label={x("পছন্দ", "Favourite")}
          onClick={() => {
            trackEvent(fav ? "remove_from_favorite" : "add_to_favorite", {
              item_id: d.id,
              module: d.module ?? "books",
              category: d.categoryKey ?? "unknown",
              price: d.p,
              currency: "BDT",
            });
            setFav((v) => !v);
          }}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-surface/90 border border-line grid place-items-center text-ink cursor-pointer"
        >
          <Icon n="Heart" s={16} c={fav ? "fill-bad text-bad" : ""} />
        </button>
        {status && (
          <span className="absolute top-2 left-2">
            <Status k={status} />
          </span>
        )}
      </div>
      <div className="p-3 flex flex-col gap-1.5 min-w-0 flex-1">
        {href ? (
          <Link href={href} onClick={selectItem} className="hover:text-accent transition-colors">
            {title}
          </Link>
        ) : (
          title
        )}
        <div className="text-[13px] text-muted truncate">{d.a}</div>
        <div className="flex gap-1.5 flex-wrap">
          <Chip kind="category">{bi(d.cat)}</Chip>
          <Cond k={d.c} />
        </div>
        {!hidePrice && <Price p={d.p} o={d.o} />}
        <div className="flex items-center justify-between text-[12px] text-muted mt-auto pt-1.5 border-t border-dashed border-line">
          <span className="inline-flex items-center gap-1">
            <Icon n="MapPin" s={13} />
            {bi(d.area)}
          </span>
          <span>{bi(d.ago)}</span>
        </div>
      </div>
    </article>
  );
}
