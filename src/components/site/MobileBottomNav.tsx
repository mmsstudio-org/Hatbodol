"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import { MOBILE_NAV } from "./nav-config";
import { useIsActive } from "./useIsActive";

export default function MobileBottomNav() {
  const x = useT2();
  const isActive = useIsActive();
  const { data: session } = useSession();
  // Guests keep the Post button but land on login first, then
  // come back to /post (the Post button is hidden in the desktop
  // header for guests; the bottom bar keeps its 5-item layout).
  const postHref = session ? "/post" : "/login?next=%2Fpost";
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-surface border-t border-line grid grid-cols-5 items-center">
      {MOBILE_NAV.map((n) =>
        n.icon === "Plus" ? (
          <Link key={n.href} href={postHref} className="grid justify-items-center -mt-5">
            <span className="w-12 h-12 rounded-full bg-accent text-accent-c grid place-items-center border-4 border-surface">
              <Icon n="Plus" />
            </span>
            <span className="text-[11px] font-medium text-accent">
              {x(n.label[0], n.label[1])}
            </span>
          </Link>
        ) : (
          <Link
            key={n.href}
            href={n.href}
            className={`grid justify-items-center gap-0.5 min-h-[44px] content-center ${
              isActive(n.href) ? "text-accent" : "text-muted"
            }`}
          >
            <Icon n={n.icon} s={22} />
            <span className="text-[11px] font-medium">
              {x(n.label[0], n.label[1])}
            </span>
          </Link>
        ),
      )}
    </nav>
  );
}
