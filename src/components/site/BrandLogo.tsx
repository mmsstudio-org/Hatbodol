"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

/**
 * Brand logo from /public/logo.png.
 * The visual height is controlled by `size`; width always follows the
 * image's own aspect ratio (never forced to a square, never overflowing).
 */
export default function BrandLogo({
  size = 40,
  href = "/",
  className = "",
}: {
  size?: number;
  href?: string | null;
  className?: string;
}) {
  const imgStyle: CSSProperties = {
    height: size,
    width: "auto",
    maxWidth: "100%",
    objectFit: "contain",
  };
  // Keep the link exactly as wide as the logo (don't stretch in flex/grid).
  const wrapStyle: CSSProperties = { width: "fit-content" };

  const content = (
    <Image
      src="/logo.png"
      alt="HatBodol"
      width={520}
      height={520}
      priority
      style={imgStyle}
    />
  );

  if (href === null) {
    return (
      <span
        className={`inline-flex items-center shrink-0 ${className}`}
        style={wrapStyle}
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label="HatBodol"
      className={`inline-flex items-center shrink-0 ${className}`}
      style={wrapStyle}
    >
      {content}
    </Link>
  );
}
