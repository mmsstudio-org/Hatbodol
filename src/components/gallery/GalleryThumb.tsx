// HatBodol — gallery thumbnail, one 16:9 landscape frame
// everywhere (home section, /gallery, admin cards, editor
// preview). Presentation only: the shared FramedImage shows the
// full image object-contain over a blurred backdrop, so nothing
// is ever cropped. YouTube items show
// the real video thumbnail: maxresdefault first, falling back to
// hqdefault when YouTube has no maxres image for that video
// (a 404, or the tiny 120px placeholder), with a play badge.

"use client";

import { useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Badge, Icon } from "@/components/ui";
import FramedImage from "@/components/FramedImage";

export interface GalleryThumbItem {
  type: "VIDEO" | "PHOTO";
  photoUrl: string | null;
  youtubeId: string | null;
}

export function youtubeThumbUrl(
  youtubeId: string,
  quality: "maxresdefault" | "hqdefault",
): string {
  return `https://img.youtube.com/vi/${youtubeId}/${quality}.jpg`;
}

export default function GalleryThumb({
  item,
  showTypeBadge = true,
  playSize = 20,
  className = "",
}: {
  item: GalleryThumbItem;
  showTypeBadge?: boolean;
  playSize?: number;
  className?: string;
}) {
  const x = useT2();
  const isVideo = item.type === "VIDEO" && Boolean(item.youtubeId);
  // Which video already fell back to hqdefault. Derived src, no
  // effect: a new video id starts at maxresdefault again.
  const [fallbackId, setFallbackId] = useState<string | null>(null);
  const src =
    isVideo && item.youtubeId
      ? youtubeThumbUrl(
          item.youtubeId,
          fallbackId === item.youtubeId ? "hqdefault" : "maxresdefault",
        )
      : item.photoUrl;

  const fallbackToHq = () => {
    if (isVideo && item.youtubeId) setFallbackId(item.youtubeId);
  };

  return (
    <span
      className={`relative block aspect-video w-full overflow-hidden bg-surface2 ${className}`}
    >
      {src ? (
        <FramedImage
          src={src}
          alt=""
          sizes="(max-width: 640px) 100vw, 640px"
          hoverZoom
          onError={fallbackToHq}
          onLoad={(e) => {
            // No maxres image: YouTube can answer with a tiny
            // 120px placeholder instead of an error.
            if (isVideo && e.currentTarget.naturalWidth <= 120) {
              fallbackToHq();
            }
          }}
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-muted">
          <Icon n={item.type === "VIDEO" ? "Play" : "Image"} s={28} />
        </span>
      )}
      {item.type === "VIDEO" && (
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-black/60 text-white">
            <Icon n="Play" s={playSize} />
          </span>
        </span>
      )}
      {showTypeBadge && (
        <span className="absolute left-2 top-2">
          <Badge t={item.type === "VIDEO" ? "acc" : "mute"}>
            {item.type === "VIDEO" ? x("ভিডিও", "Video") : x("ছবি", "Photo")}
          </Badge>
        </span>
      )}
    </span>
  );
}
