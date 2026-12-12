// HatBodol — Hall of Fame card + viewer (13 Dec 2026).
// Shared by the home section and the /hall-of-fame page. A card
// shows the YouTube thumbnail or the photo, the title and the
// rich-text description (truncated). Clicking opens the viewer:
// YouTube embed player for videos, full photo lightbox for photos,
// with the full description below.

"use client";

import { useEffect } from "react";
import { useLang, useT2 } from "@/lib/i18n";
import type { HallOfFameCard as HallOfFameCardData } from "@/lib/hall-of-fame";
import { Badge, Icon } from "@/components/ui";
import { BlogContent } from "@/components/blog/BlogContent";

export function hallOfFameTitle(
  item: HallOfFameCardData,
  lang: "bn" | "en",
): string {
  return lang === "en" && item.titleEn ? item.titleEn : item.titleBn;
}

export function hallOfFameDescription(
  item: HallOfFameCardData,
  lang: "bn" | "en",
): unknown {
  return lang === "en"
    ? (item.descriptionEn ?? item.descriptionBn)
    : (item.descriptionBn ?? item.descriptionEn);
}

export function hallOfFameThumb(item: HallOfFameCardData): string | null {
  if (item.type === "VIDEO" && item.youtubeId) {
    return `https://i.ytimg.com/vi/${item.youtubeId}/hqdefault.jpg`;
  }
  return item.photoUrl;
}

export function HallOfFameCard({
  item,
  onOpen,
}: {
  item: HallOfFameCardData;
  onOpen: (item: HallOfFameCardData) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const thumb = hallOfFameThumb(item);
  const description = hallOfFameDescription(item, lang);
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="text-left bg-surface border border-line rounded-lg overflow-hidden cursor-pointer hover:border-accent transition-colors grid content-start"
    >
      <span className="relative block aspect-video bg-surface2">
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-muted">
            <Icon n={item.type === "VIDEO" ? "Play" : "Image"} s={28} />
          </span>
        )}
        {item.type === "VIDEO" && (
          <span className="absolute inset-0 grid place-items-center">
            <span className="w-12 h-12 rounded-full bg-ink/55 text-white grid place-items-center">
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
          {hallOfFameTitle(item, lang)}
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

export function HallOfFameViewer({
  item,
  onClose,
}: {
  item: HallOfFameCardData;
  onClose: () => void;
}) {
  const x = useT2();
  const lang = useLang();
  const description = hallOfFameDescription(item, lang);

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
        className="absolute inset-0 bg-ink/60"
      />
      <div className="relative w-full sm:w-[760px] bg-surface border border-line rounded-xl shadow-xl flex flex-col max-h-[calc(100dvh-2rem)]">
        <div className="flex items-center justify-between gap-3 px-5 h-14 border-b border-line shrink-0">
          <h3 className="font-serif font-bold text-[16px] truncate">
            {hallOfFameTitle(item, lang)}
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
            <div className="aspect-video bg-ink">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}?autoplay=1&rel=0`}
                title={hallOfFameTitle(item, lang)}
                className="w-full h-full"
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : item.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.photoUrl}
              alt={hallOfFameTitle(item, lang)}
              className="w-full max-h-[70dvh] object-contain bg-ink/5"
            />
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
