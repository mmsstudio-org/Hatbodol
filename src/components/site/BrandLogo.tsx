"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

/**
 * Brand logo from /public/logo.png — the single logo component used by the
 * navbar, mobile drawer, footer, login and admin chrome.
 *
 * `size` controls the visual height; width follows the image's own aspect
 * ratio (never forced square, never stretched to fill a flex/grid slot).
 *
 * Sizing uses string CSS values only (no numeric styles on next/image) so the
 * SSR HTML and the client render byte-for-byte.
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
  const wrapClass = ["inline-flex items-center shrink-0", className]
    .filter(Boolean)
    .join(" ");

  // Keep the link exactly as wide as the logo (don't stretch in flex/grid).
  const wrapStyle: CSSProperties = {
    width: "fit-content",
    height: `${size}px`,
  };

  const logo = (
    <Image
      src="/logo.png"
      alt="HatBodol"
      width={520}
      height={520}
      priority
      className="h-full w-auto object-contain"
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
      aria-label="HatBodol"
      className={wrapClass}
      style={wrapStyle}
    >
      {logo}
    </Link>
  );
}
