// HatBadal — home Gallery section (13 Dec 2026).
// Six published items in two rows (desktop 3 cols x 2 rows),
// server-driven like the other home sections. The section renders
// only when at least one published item exists, so the home page
// never shows an empty box. "আরো দেখুন" routes to /gallery.

"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { useHomeCopy, type HomeCopy } from "@/lib/home-copy-client";
import type { GalleryCard as GalleryCardData } from "@/lib/gallery";
import { SkeletonBlock, SkeletonCardGrid } from "@/components/ui";
import { SectionHead } from "./LandingParts";
import {
  GalleryCard,
  GalleryViewer,
} from "../gallery/_components/GalleryCard";

export default function LandingGallery({ copy }: { copy: HomeCopy }) {
  const x = useT2();
  const c = useHomeCopy(copy);
  const [open, setOpen] = useState<GalleryCardData | null>(null);

  const { data, isPending, isError } = useQuery({
    queryKey: ["gallery", "home"],
    queryFn: () =>
      apiGet<{ items: GalleryCardData[]; total: number }>(
        "/api/gallery?perPage=6&sort=manual",
      ),
  });
  const items = data?.items ?? [];
  if (isPending) {
    return (
      <section className="container py-12 md:py-16" aria-busy="true">
        <div className="grid gap-2" aria-hidden>
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="h-8 w-72" />
          <SkeletonBlock className="h-4 w-96" />
        </div>
        <SkeletonCardGrid imageAspect="aspect-video"
          cards={6}
          label={x("গ্যালারি লোড হচ্ছে", "Loading gallery")}
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        />
      </section>
    );
  }
  if (isError || items.length === 0) return null;

  return (
    <section className="container py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionHead
          eyebrow={c("home_gallery_eyebrow")}
          title={c("home_gallery_title")}
          sub={c("home_gallery_sub")}
        />
        <Link
          href="/gallery"
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
        >
          {c("home_gallery_see_more")}
        </Link>
      </div>

      <div
        className={
          items.length <= 1
            ? "mt-6 grid gap-4 sm:w-1/2 lg:w-1/3"
            : items.length === 2
              ? "mt-6 grid gap-4 sm:grid-cols-2 lg:w-2/3"
              : "mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {items.map((item) => (
          <GalleryCard key={item.id} item={item} onOpen={setOpen} />
        ))}
      </div>

      {open && (
        <GalleryViewer item={open} onClose={() => setOpen(null)} />
      )}
    </section>
  );
}
