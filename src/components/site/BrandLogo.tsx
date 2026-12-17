"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";

/**
 * Brand logo from Site Settings — the single logo component used
 * by the navbar, mobile drawer, footer, login, onboarding, admin
 * chrome, 404 and offline pages. The image loads through
 * /api/brand/logo, which redirects to the configured logo (or the
 * bundled fallback), so changing the logo in Site Settings updates
 * every surface. A plain img is used because the configured logo
 * can live on any storage host and in any image format.
 *
 * `size` controls the visual height; width follows the image's own
 * aspect ratio (never forced square, never stretched to fill a
 * flex/grid slot).
 */
export default function BrandLogo({
  size = 40,
  href = "/",
  className,
}: {
  size?: number;
  href?: string | null;
  className?: string;
}) {
  const [src, setSrc] = useState("/api/brand/logo");
  const wrapClass = ["inline-flex items-center shrink-0", className]
    .filter(Boolean)
    .join(" ");

  // Keep the link exactly as wide as the logo (don't stretch in flex/grid).
  const wrapStyle: CSSProperties = {
    width: "fit-content",
    height: `${size}px`,
  };

  const logo = (
    // eslint-disable-next-line @next/next/no-img-element -- configured logo can be any host/format; see header comment
    <img
      src={src}
      alt="HatBadal"
      width={520}
      height={520}
      fetchPriority="high"
      className="h-full w-auto object-contain"
      onError={() => {
        if (src !== "/logo.png") setSrc("/logo.png");
      }}
    />
  );

  if (href === null) {
    return (
      <span className={wrapClass} style={wrapStyle}>
        {logo}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label="HatBadal"
      className={wrapClass}
      style={wrapStyle}
    >
      {logo}
    </Link>
  );
}
