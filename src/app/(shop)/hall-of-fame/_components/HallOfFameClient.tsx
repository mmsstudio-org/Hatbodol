// HatBodol — /hall-of-fame page (13 Dec 2026).
// Every published award, photo and YouTube video: filter
// All / Videos / Photos, sort manual / newest / oldest, paginated
// 12 per page. Video click opens the YouTube embed modal, photo
// click opens the lightbox.

"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import type {
  HallOfFameCard as HallOfFameCardData,
  HallOfFameSort,
} from "@/lib/hall-of-fame";
import { Chip, Icon, Pagination } from "@/components/ui";
import {
  HallOfFameCard,
  HallOfFameViewer,
} from "./HallOfFameCard";

const PER_PAGE = 12;

const FILTERS: { key: string; label: [string, string] }[] = [
  { key: "all", label: ["সব", "All"] },
  { key: "video", label: ["ভিডিও", "Videos"] },
  { key: "photo", label: ["ছবি", "Photos"] },
];

const SORTS: { key: HallOfFameSort; label: [string, string] }[] = [
  { key: "manual", label: ["সাজানো ক্রম", "Featured order"] },
  { key: "newest", label: ["নতুন আগে", "Newest first"] },
  { key: "oldest", label: ["পুরনো আগে", "Oldest first"] },
];

export default function HallOfFameClient() {
  const x = useT2();
  const [type, setType] = useState("all");
  const [sort, setSort] = useState<HallOfFameSort>("manual");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<HallOfFameCardData | null>(null);

  const { data, isPending: loading } = useQuery({
    queryKey: ["hall-of-fame", type, sort, page],
    queryFn: () =>
      apiGet<{
        items: HallOfFameCardData[];
        total: number;
        totalPages: number;
      }>(
        `/api/hall-of-fame?type=${type}&sort=${sort}&page=${page}&perPage=${PER_PAGE}`,
      ),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  return (
    <div className="container py-10 md:py-14">
      <div className="flex items-center gap-3">
        <span className="w-12 h-12 rounded-full bg-accent-s text-accent grid place-items-center shrink-0">
          <Icon n="Trophy" s={24} />
        </span>
        <div>
          <h1 className="font-serif font-bold text-[26px] md:text-[34px] leading-tight">
            {x("হল অব ফেম", "Hall of Fame")}
          </h1>
          <p className="text-[15px] text-muted">
            {x(
              "আমাদের পুরস্কার, ছবি আর ভিডিওর সংগ্রহ",
              "Our collection of awards, photos and videos",
            )}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <Chip
            key={f.key}
            on={type === f.key}
            onClick={() => {
              setType(f.key);
              setPage(1);
            }}
          >
            {x(f.label[0], f.label[1])}
          </Chip>
        ))}
        <span className="flex-1" />
        <label className="flex items-center gap-2 text-[13px] text-muted">
          {x("সাজান", "Sort")}
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as HallOfFameSort);
              setPage(1);
            }}
            className="h-10 px-2 rounded-[6px] bg-surface border border-line outline-none text-[14px] text-ink focus:border-accent cursor-pointer"
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {x(s.label[0], s.label[1])}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <p className="py-10 text-[14px] text-muted">
          {x("লোড হচ্ছে…", "Loading…")}
        </p>
      ) : items.length === 0 ? (
        <div className="mt-6 border border-dashed border-line rounded-lg p-10 text-center grid gap-2 justify-items-center bg-surface">
          <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
            <Icon n="Trophy" s={24} />
          </span>
          <p className="font-serif font-bold text-[17px]">
            {x("এখনো কিছু নেই", "Nothing here yet")}
          </p>
          <p className="text-[14px] text-muted">
            {type === "video"
              ? x("এখনো কোনো ভিডিও যোগ হয়নি।", "No videos have been added yet.")
              : type === "photo"
                ? x("এখনো কোনো ছবি যোগ হয়নি।", "No photos have been added yet.")
                : x(
                    "শীঘ্রই আমাদের পুরস্কার, ছবি আর ভিডিও এখানে আসবে।",
                    "Our awards, photos and videos will appear here soon.",
                  )}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <HallOfFameCard key={item.id} item={item} onOpen={setOpen} />
            ))}
          </div>
          <div className="mt-6">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              perPage={PER_PAGE}
              onChange={setPage}
            />
          </div>
        </>
      )}

      {open && (
        <HallOfFameViewer item={open} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
