// HatBodol — Gallery card + viewer (13 Dec 2026).
// Shared by the home section and the /gallery page. A card
// shows the YouTube thumbnail or the photo, the title and the
// rich-text description (truncated). Clicking opens the viewer:
// YouTube embed player for videos, full photo lightbox for photos,
// with the full description below.

"use client";

import { useEffect } from "react";
import { useLang, useT2 } from "@/lib/i18n";
import type { GalleryCard as GalleryCardData } from "@/lib/gallery";
import { Badge, Icon } from "@/components/ui";
import { BlogContent } from "@/components/blog/BlogContent";
import OptimizedImage from "@/components/OptimizedImage";

export function galleryTitle(
  item: GalleryCardData,
  lang: "bn" | "en",
): string {
  return lang === "en" && item.titleEn ? item.titleEn : item.titleBn;
}

export function galleryDescription(
  item: GalleryCardData,
  lang: "bn" | "en",
): unknown {
  return lang === "en"
    ? (item.descriptionEn ?? item.descriptionBn)
    : (item.descriptionBn ?? item.descriptionEn);
}

export function galleryThumb(item: GalleryCardData): string | null {
  if (item.type === "VIDEO" && item.youtubeId) {
    return `https://i.ytimg.com/vi/${item.youtubeId}/hqdefault.jpg`;
  }
  return item.photoUrl;
}

export function GalleryCard({
  item,
  onOpen,
}: {
  item: GalleryCardData;
  onOpen: (item: GalleryCardData) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const thumb = galleryThumb(item);
  const description = galleryDescription(item, lang);
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="text-left bg-surface border border-line rounded-lg overflow-hidden cursor-pointer hover:border-accent transition-colors grid content-start h-full w-full"
    >
      <span className="relative block aspect-video bg-surface2">
        {thumb ? (
          <OptimizedImage
            src={thumb}
            alt=""
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-muted">
            <Icon n={item.type === "VIDEO" ? "Play" : "Image"} s={28} />
          </span>
        )}
        {item.type === "VIDEO" && (
          <span className="absolute inset-0 grid place-items-center">
            <span className="w-12 h-12 rounded-full bg-black/60 text-white grid place-items-center">
              <Icon n="Play" s={20} />
            </span>
          </span>
        )}
        <span className="absolute top-2 left-2">
          <Badge t={item.type === "VIDEO" ? "acc" : "mute"}>
            {item.type === "VIDEO" ? x("ভিডিও", "Video") : x("ছবি", "Photo")}
          </Badge>
        </span>
      </span>
      <span className="p-4 grid gap-1.5">
        <span className="font-serif font-bold text-[16px] leading-snug line-clamp-2">
          {galleryTitle(item, lang)}
        </span>
        {description != null && (
          <span className="text-[13px] text-muted leading-relaxed line-clamp-3 [&_p]:m-0">
            <BlogContent content={description} />
          </span>
        )}
      </span>
    </button>
  );
}

export function GalleryViewer({
  item,
  onClose,
}: {
  item: GalleryCardData;
  onClose: () => void;
}) {
  const x = useT2();
  const lang = useLang();
  const description = galleryDescription(item, lang);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={onClose}
        className="absolute inset-0 bg-black/70"
      />
      <div className="relative w-full sm:w-[760px] bg-surface border border-line rounded-xl shadow-xl flex flex-col max-h-[calc(100dvh-2rem)]">
        <div className="flex items-center justify-between gap-3 px-5 h-14 border-b border-line shrink-0">
          <h3 className="font-serif font-bold text-[16px] truncate">
            {galleryTitle(item, lang)}
          </h3>
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={onClose}
            className="w-10 h-10 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
          >
            <Icon n="X" />
          </button>
        </div>
        <div className="overflow-y-auto min-h-0">
          {item.type === "VIDEO" && item.youtubeId ? (
            <div className="aspect-video bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}?autoplay=1&rel=0`}
                title={galleryTitle(item, lang)}
                className="w-full h-full"
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : item.photoUrl ? (
            <div className="relative w-full h-[70dvh] bg-surface2">
              <OptimizedImage
                src={item.photoUrl}
                alt={galleryTitle(item, lang)}
                sizes="(max-width: 800px) 100vw, 760px"
                className="absolute inset-0 w-full h-full object-contain"
              />
            </div>
          ) : null}
          {description != null && (
            <div className="p-5 text-[15px] leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0">
              <BlogContent content={description} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
