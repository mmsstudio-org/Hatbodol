// HatBodol — shared pagination. Used on every list: listings feed,
// my listings, proposals, notifications, and every admin panel
// (users, listings, review, reports, donations, audit, areas).
// Mobile first: prev / next + "Page X of Y". Desktop adds numbered
// buttons. Page numbers are compacted with ellipses.

"use client";

import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/icons";

function pageList(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, 2, totalPages - 1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push("…");
    out.push(sorted[i]);
  }
  return out;
}

export function Pagination({
  page,
  totalPages,
  total,
  perPage,
  onChange,
}: {
  page: number;
  totalPages: number;
  total?: number;
  perPage?: number;
  onChange: (page: number) => void;
}) {
  const x = useT2();
  if (totalPages <= 1 && total === undefined) return null;
  if (totalPages <= 1) {
    return (
      <p className="text-[13px] text-muted">
        {x("মোট", "Total")}: {total}
      </p>
    );
  }
  const from = total !== undefined && perPage ? (page - 1) * perPage + 1 : null;
  const to =
    total !== undefined && perPage ? Math.min(page * perPage, total) : null;

  const btn =
    "min-w-11 h-11 px-3 grid place-items-center rounded-[6px] border border-line bg-surface text-[14px] font-medium hover:bg-surface2 disabled:opacity-45 cursor-pointer";

  return (
    <nav
      className="flex flex-wrap items-center gap-2"
      aria-label={x("পেজ", "Pagination")}
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={btn}
        aria-label={x("আগের পেজ", "Previous page")}
      >
        <Icon n="ChevronLeft" s={18} />
      </button>

      <span className="text-[13px] text-muted px-1 sm:hidden">
        {x("পেজ", "Page")} {page} / {totalPages}
      </span>

      <span className="hidden sm:flex items-center gap-1.5">
        {pageList(page, totalPages).map((p, i) =>
          p === "…" ? (
            <span key={`gap-${i}`} className="px-1 text-muted text-[14px]">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={`${btn} ${p === page ? "bg-accent text-accent-c border-accent hover:bg-accent-h" : ""}`}
            >
              {p}
            </button>
          ),
        )}
      </span>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className={btn}
        aria-label={x("পরের পেজ", "Next page")}
      >
        <Icon n="ChevronRight" s={18} />
      </button>

      {from !== null && to !== null && total !== undefined && (
        <span className="text-[13px] text-muted ml-auto">
          {from}–{to} / {total}
        </span>
      )}
    </nav>
  );
}
