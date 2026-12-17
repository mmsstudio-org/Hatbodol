"use client";

// HatBadal — image rendering with Next Image optimisation for
// Google Drive thumbnails. Storage providers can live on any
// admin-configured host, so those keep plain <img>; Drive has one
// known host (drive.google.com, allowed in next.config) and gets
// resized WebP/AVIF variants from Next instead of the raw
// thumbnail. Parent must be position:relative for the fill layout.
// A broken URL falls back to a neutral block instead of the
// browser's broken-image icon.

import { useState, type SyntheticEvent } from "react";
import Image from "next/image";

function isDriveImage(src: string): boolean {
  try {
    return new URL(src).hostname === "drive.google.com";
  } catch {
    return false;
  }
}

export default function OptimizedImage({
  src,
  alt,
  className,
  sizes = "(max-width: 768px) 100vw, 800px",
  onError,
  onLoad,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  onError?: () => void;
  onLoad?: (e: SyntheticEvent<HTMLImageElement>) => void;
}) {
  // Remember which src failed so a changed src (for example a
  // thumbnail quality fallback) gets a fresh chance to load.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;
  // Skeleton shimmer only while this src is still loading; once
  // loaded it is removed so no shimmer shows behind/around the
  // image (for example in contain letterbox space).
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const shimmer = loadedSrc === src ? "" : "skeleton-shimmer ";
  const handleLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    setLoadedSrc(src);
    onLoad?.(e);
  };
  const handleError = () => {
    setFailedSrc(src);
    onError?.();
  };

  if (failed) {
    return (
      <span
        aria-label={alt}
        role="img"
        className={`bg-surface2 ${className ?? ""}`}
      />
    );
  }

  if (isDriveImage(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        onError={handleError}
        onLoad={handleLoad}
        className={`${shimmer}${className ?? ""}`}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={handleError}
      onLoad={handleLoad}
      className={`${shimmer}${className ?? ""}`}
    />
  );
}
