"use client";

import Link from "next/link";
import { useT2 } from "@/lib/i18n";
import { NAV } from "./nav-config";
import { useIsActive } from "./useIsActive";

export default function DesktopLinks() {
  const x = useT2();
  const isActive = useIsActive();
  return (
    <nav className="hidden lg:flex items-center text-[14px] gap-0.5 whitespace-nowrap">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={`px-2.5 h-10 grid place-items-center rounded-[6px] transition-colors ${
            isActive(n.href)
              ? "text-accent font-semibold bg-accent-s"
              : "text-ink hover:bg-surface2"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {x(n.label[0], n.label[1])}
            {n.soon && (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-muted bg-surface2 border border-line rounded-full px-1.5 leading-[18px]">
                {x("শীঘ্রই", "Soon")}
              </span>
            )}
          </span>
        </Link>
      ))}
    </nav>
  );
}
