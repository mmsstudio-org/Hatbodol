// HatBadal — shared pagination. Used on every list: listings feed,
// my listings, proposals, notifications, and every admin panel
// (users, listings, review, reports, donations, audit, areas).
// Mobile first: prev / next + "Page X of Y". Desktop adds numbered
// buttons. Page numbers are compacted with ellipses.

"use client";

import { num, useLang, useT2 } from "@/lib/i18n";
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
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  if (totalPages <= 1 && (total === undefined || total === 0)) return null;
  if (totalPages <= 1) {
    return (
      <p className="text-[13px] text-muted">
        {x("মোট", "Total")}: {n(total ?? 0)}
      </p>
    );
  }
  const from = total !== undefined && perPage ? (page - 1) * perPage + 1 : null;
  const to =
    total !== undefined && perPage ? Math.min(page * perPage, total) : null;

  // One background per button on purpose: the base used to carry
  // bg-surface while the active state appended bg-accent, and two
  // background-color utilities on one element resolve by stylesheet
  // order, not class order — so the accent lost and the active page
  // blended into the background. Idle and active now get exactly
  // one background each, and the active one is bold with a shadow
  // so the number stays readable in light and dark themes.
  const btnBase =
    "min-w-11 h-11 px-3 grid place-items-center rounded-[6px] border text-[14px] font-medium disabled:opacity-45 cursor-pointer";
  const btnIdle = "border-line bg-surface hover:bg-surface2";
  const btnActive =
    "border-accent bg-accent text-accent-c font-bold shadow-sm hover:bg-accent-h";

  return (
    <nav
      className="flex flex-wrap items-center gap-2"
      aria-label={x("পেজ", "Pagination")}
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={`${btnBase} ${btnIdle}`}
        aria-label={x("আগের পেজ", "Previous page")}
      >
        <Icon n="ChevronLeft" s={18} />
      </button>

      <span className="text-[13px] text-muted px-1 sm:hidden">
        {x("পেজ", "Page")} {n(page)} / {n(totalPages)}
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
              className={`${btnBase} ${p === page ? btnActive : btnIdle}`}
            >
              {n(p)}
            </button>
          ),
        )}
      </span>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className={`${btnBase} ${btnIdle}`}
        aria-label={x("পরের পেজ", "Next page")}
      >
        <Icon n="ChevronRight" s={18} />
      </button>

      {from !== null && to !== null && total !== undefined && (
        <span className="text-[13px] text-muted ml-auto">
          {n(from)}–{n(to)} / {n(total)}
        </span>
      )}
    </nav>
  );
}
