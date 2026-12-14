// HatBodol — the one 16:9 content-photo frame used everywhere.
//
// Every content/photo image (listing photos, gallery photos,
// tutor photos, admin thumbs) renders inside an aspect-video
// frame with object-contain, so the full image is always visible
// and never cropped, whatever its original shape. The one
// user-approved exception is blog imagery (mode="crop-reveal"):
// blog cards (16:9) and the article cover (2:1) centre-crop with
// object-cover at rest, and hover/focus/active fades that layer
// out to reveal the full contained image underneath, with no
// layout shift. The source file is still never cropped.
// The empty space is filled with a blurred, scaled copy of the
// same image (decorative, aria-hidden) over the theme surface.
// Hover zoom is a transform on the contained image only; the
// source file and its display box are never cropped. Uploads are
// untouched: no aspect crop ever happens on upload.
//
// Excluded by design: avatars/profile pictures (round), the brand
// logo, icons and QR codes keep their own shapes and do not use
// this component.
//
// The frame is always w-full; callers control the width through
// their wrapper (a card column, a w-20 thumb box, and so on).

import type { ReactNode, SyntheticEvent } from "react";
import OptimizedImage from "@/components/OptimizedImage";

/** 16:9 frame for generated fallbacks (book cover, module panel,
 *  title cover) so they match photo frames exactly. */
export function ImageFrame({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`relative block aspect-video w-full overflow-hidden bg-surface2 ${className}`}
    >
      {children}
    </span>
  );
}

export default function FramedImage({
  src,
  alt,
  sizes,
  className = "",
  hoverZoom = false,
  backdrop = true,
  mode = "contain",
  aspectClass = "aspect-video",
  onError,
  onLoad,
}: {
  src: string;
  alt: string;
  sizes?: string;
  /** Extra frame classes (rounded, border). Width stays w-full. */
  className?: string;
  /** Subtle transform zoom on hover; never a crop. */
  hoverZoom?: boolean;
  /** Blurred same-image backdrop behind the contained image. */
  backdrop?: boolean;
  /** contain: full image, never cropped (default everywhere).
   *  crop-reveal: blog-only centre crop at rest, full image on
   *  hover/focus/active. */
  mode?: "contain" | "crop-reveal";
  /** Frame ratio class; aspect-video except the blog article
   *  cover, which is aspect-[2/1]. */
  aspectClass?: string;
  onError?: () => void;
  onLoad?: (e: SyntheticEvent<HTMLImageElement>) => void;
}) {
  return (
    <span
      className={`group relative block ${aspectClass} w-full overflow-hidden bg-surface2 ${className}`}
    >
      {backdrop && (
        <span aria-hidden className="absolute inset-0 overflow-hidden">
          <OptimizedImage
            src={src}
            alt=""
            sizes={sizes}
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl"
          />
        </span>
      )}
      <OptimizedImage
        src={src}
        alt={alt}
        sizes={sizes}
        onError={onError}
        onLoad={onLoad}
        className={`absolute inset-0 h-full w-full object-contain ${
          hoverZoom
            ? "transition-transform duration-300 group-hover:scale-[1.03]"
            : ""
        }`}
      />
      {mode === "crop-reveal" && (
        <span
          aria-hidden
          className="absolute inset-0 transition-opacity duration-300 group-hover:opacity-0 group-focus-within:opacity-0 group-active:opacity-0"
        >
          <OptimizedImage
            src={src}
            alt=""
            sizes={sizes}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        </span>
      )}
    </span>
  );
}
