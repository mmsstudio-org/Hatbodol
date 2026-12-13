// HatBodol — home Gallery section (13 Dec 2026).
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
import type { GalleryCard as GalleryCardData } from "@/lib/gallery";
import { SkeletonBlock, SkeletonCardGrid } from "@/components/ui";
import { SectionHead } from "./LandingParts";
import {
  GalleryCard,
  GalleryViewer,
} from "../gallery/_components/GalleryCard";

export default function LandingGallery() {
  const x = useT2();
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
        <SkeletonCardGrid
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
          eyebrow={x("গ্যালারি", "Gallery")}
          title={x("ছবি ও ভিডিওতে আমাদের কাজ", "Our work in photos and videos")}
          sub={x(
            "পেশাদার কনটেন্ট, টিউটোরিয়াল, ছবি আর ভিডিও এক জায়গায়",
            "Professional content, tutorials, photos and videos in one place",
          )}
        />
        <Link
          href="/gallery"
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
        >
          {x("আরো দেখুন", "See more")}
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
