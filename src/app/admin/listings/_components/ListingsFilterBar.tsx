// HatBodol — admin listings sticky filter bar.

"use client";

import { num } from "@/lib/i18n";
import { Icon, NativeSelect } from "@/components/ui";
import {
  LISTING_SORT_OPTIONS, type ListingSort,
} from "@/lib/listing-sort";
import { FILTERS } from "./listings-shared";
import type { useAdminListings } from "./useAdminListings";

export default function ListingsFilterBar({
  a,
}: {
  a: ReturnType<typeof useAdminListings>;
}) {
  const {
    x, lang, qInput, setQ, setQInput, filter, setFilter,
    setModuleFilter, sort, setSort, setPage, moduleOptions,
    effectiveModuleFilter, data,
  } = a;
  return (
    <>
{/* Compact sticky filter bar: search + status + module + sort
    in one row (wraps on small screens), stuck under the admin
    header (h-14, lg:h-16) while the list scrolls. */}
<div className="sticky top-14 lg:top-16 z-20 bg-bg py-2 mb-3 border-b border-line">
  <div className="flex flex-wrap items-center gap-2">
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setQ(qInput.trim());
        setPage(1);
      }}
      className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line basis-full sm:basis-auto sm:flex-1 min-w-0"
    >
      <Icon n="Search" s={18} c="text-muted" />
      <input
        value={qInput}
        onChange={(e) => setQInput(e.target.value)}
        placeholder={x("Title, slug, ID, বিক্রেতা, email, phone", "Title, slug, ID, seller, email, phone")}
        aria-label={x("বিজ্ঞাপন খুঁজুন", "Search listings")}
        className="flex-1 bg-transparent outline-none min-w-0 text-[14px] placeholder:text-muted"
      />
    </form>
    <NativeSelect
      ariaLabel={x("অবস্থা অনুযায়ী", "Filter by status")}
      value={filter}
      onChange={(v) => {
        setFilter(v);
        setPage(1);
      }}
      className="flex-1 min-w-[132px] sm:flex-none sm:w-44"
      options={FILTERS.map(([k, label]) => ({
        value: k,
        label: `${x(label[0], label[1])}${data?.counts ? ` (${num(data.counts[k] ?? 0, lang)})` : ""}`,
      }))}
    />
    <NativeSelect
      ariaLabel={x("মডিউল অনুযায়ী", "Filter by module")}
      value={effectiveModuleFilter}
      onChange={(v) => {
        setModuleFilter(v);
        setPage(1);
      }}
      className="flex-1 min-w-[132px] sm:flex-none sm:w-44"
      options={moduleOptions.map(([k, label]) => ({
        value: k,
        label: `${x(label[0], label[1])}${data?.moduleCounts ? ` (${num(data.moduleCounts[k] ?? 0, lang)})` : ""}`,
      }))}
    />
    <NativeSelect
      ariaLabel={x("সাজান", "Sort listings")}
      value={sort}
      onChange={(v) => {
        setSort(v as ListingSort);
        setPage(1);
      }}
      className="flex-1 min-w-[150px] sm:flex-none sm:w-48"
      options={LISTING_SORT_OPTIONS.map(([v, bn, en]) => ({
        value: v,
        label: x(bn, en),
      }))}
    />
  </div>
</div>
    </>
  );
}
