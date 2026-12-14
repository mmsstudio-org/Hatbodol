"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import { MOBILE_NAV } from "./nav-config";
import { useIsActive } from "./useIsActive";

// Exactly five items in one row (Home, Books, Post centre,
// Proposals, Profile), equal flex columns so nothing wraps or
// drops below the bar. Width is inset-x-0 (never 100vw, which
// overflows by the scrollbar width), labels truncate at 13px,
// targets are at least 44px, and the bar pads for the iOS
// safe-area inset. Page content keeps matching bottom padding
// in SiteShell so the bar never covers the footer.
export default function MobileBottomNav() {
  const x = useT2();
  const isActive = useIsActive();
  const { data: session } = useSession();
  // Guests keep the Post button but land on login first, then
  // come back to /post (the Post button is hidden in the desktop
  // header for guests; the bottom bar keeps its 5-item layout).
  const postHref = session ? "/post" : "/login?next=%2Fpost";
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 box-border flex h-[calc(4rem+env(safe-area-inset-bottom))] items-stretch border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      {MOBILE_NAV.map((n) =>
        n.icon === "Plus" ? (
          <Link
            key={n.href}
            href={postHref}
            className="grid min-h-11 min-w-0 flex-1 content-center justify-items-center"
          >
            <span className="-mt-5 grid h-12 w-12 place-items-center rounded-full border-4 border-surface bg-accent text-accent-c">
              <Icon n="Plus" />
            </span>
            <span className="w-full truncate px-0.5 text-center text-[13px] font-medium text-accent">
              {x(n.label[0], n.label[1])}
            </span>
          </Link>
        ) : (
          <Link
            key={n.href}
            href={n.href}
            className={`grid min-h-11 min-w-0 flex-1 content-center justify-items-center gap-0.5 ${
              isActive(n.href) ? "text-accent" : "text-muted"
            }`}
          >
            <Icon n={n.icon} s={22} />
            <span className="w-full truncate px-0.5 text-center text-[13px] font-medium">
              {x(n.label[0], n.label[1])}
            </span>
          </Link>
        ),
      )}
    </nav>
  );
}
