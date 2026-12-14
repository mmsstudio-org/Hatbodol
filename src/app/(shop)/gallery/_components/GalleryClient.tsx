// HatBodol — /gallery page (13 Dec 2026).
// Every published photo and YouTube video: filter
// All / Videos / Photos, sort manual / newest / oldest, paginated
// 12 per page. Video click opens the YouTube embed modal, photo
// click opens the lightbox.

"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import type {
  GalleryCard as GalleryCardData,
  GallerySort,
} from "@/lib/gallery";
import {
  Btn,
  Chip,
  Empty,
  Icon,
  Pagination,
  SkeletonCardGrid,
} from "@/components/ui";
import {
  GalleryCard,
  GalleryViewer,
} from "./GalleryCard";
import { trackEvent } from "@/lib/analytics";

const PER_PAGE = 12;

const FILTERS: { key: string; label: [string, string] }[] = [
  { key: "all", label: ["সব", "All"] },
  { key: "video", label: ["ভিডিও", "Videos"] },
  { key: "photo", label: ["ছবি", "Photos"] },
];

const SORTS: { key: GallerySort; label: [string, string] }[] = [
  { key: "manual", label: ["সাজানো ক্রম", "Featured order"] },
  { key: "newest", label: ["নতুন আগে", "Newest first"] },
  { key: "oldest", label: ["পুরনো আগে", "Oldest first"] },
];

export default function GalleryClient() {
  const x = useT2();
  const [type, setType] = useState("all");
  const [sort, setSort] = useState<GallerySort>("manual");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<GalleryCardData | null>(null);

  const { data, isPending: loading, isError: loadError, refetch } = useQuery({
    queryKey: ["gallery", type, sort, page],
    queryFn: () =>
      apiGet<{
        items: GalleryCardData[];
        total: number;
        totalPages: number;
      }>(
        `/api/gallery?type=${type}&sort=${sort}&page=${page}&perPage=${PER_PAGE}`,
      ),
  });
  const items = data?.items ?? [];
  const galleryViewFired = useRef(false);
  useEffect(() => {
    if (galleryViewFired.current) return;
    galleryViewFired.current = true;
    trackEvent("gallery_view", { page_path: "/gallery" });
  }, []);
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  return (
    <div className="container py-6 md:py-10">
      <div className="flex items-center gap-3">
        <span className="w-12 h-12 rounded-full bg-accent-s text-accent grid place-items-center shrink-0">
          <Icon n="Images" s={24} />
        </span>
        <div>
          <h1 className="font-serif font-bold text-[26px] md:text-[34px] leading-tight">
            {x("গ্যালারি", "Gallery")}
          </h1>
          <p className="text-[15px] text-muted">
            {x(
              "আমাদের পেশাদার কনটেন্ট, টিউটোরিয়াল, ছবি আর ভিডিওর সংগ্রহ",
              "Our collection of professional content, tutorials, photos and videos",
            )}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-2">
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
        <label className="flex items-center gap-2 text-[13px] text-muted ml-auto">
          {x("সাজান", "Sort")}
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as GallerySort);
              setPage(1);
            }}
            className="h-11 px-2 rounded-[6px] bg-surface border border-line outline-none text-[14px] text-ink focus:border-accent cursor-pointer"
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
        <SkeletonCardGrid imageAspect="aspect-video"
          cards={9}
          label={x("গ্যালারি লোড হচ্ছে", "Loading gallery")}
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        />
      ) : loadError ? (
        <div className="mt-6">
          <Empty
            icon="TriangleAlert"
            title={x("গ্যালারি লোড হয়নি", "Gallery did not load")}
            text={x("আবার চেষ্টা করুন।", "Please try again.")}
            action={
              <Btn size="sm" v="secondary" onClick={() => void refetch()}>
                {x("আবার চেষ্টা", "Retry")}
              </Btn>
            }
          />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6">
          <Empty
            icon="Images"
            title={x("এখনো কিছু নেই", "Nothing here yet")}
            text={
              type === "video"
                ? x("এখনো কোনো ভিডিও যোগ হয়নি।", "No videos have been added yet.")
                : type === "photo"
                  ? x("এখনো কোনো ছবি যোগ হয়নি।", "No photos have been added yet.")
                  : x(
                      "শীঘ্রই আমাদের ছবি আর ভিডিও এখানে আসবে।",
                      "Our photos and videos will appear here soon.",
                    )
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <GalleryCard key={item.id} item={item} onOpen={setOpen} />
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
        <GalleryViewer item={open} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
