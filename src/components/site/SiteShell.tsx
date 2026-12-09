"use client";

import Link from "next/link";
import { Suspense, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { useT2 } from "@/lib/i18n";
import { Icon, LinkBtn } from "@/components/ui";
import DesktopLinks from "./DesktopLinks";
import SearchForm from "./SearchForm";
import ProfileMenu from "./ProfileMenu";
import MobileBottomNav from "./MobileBottomNav";
import MobileDrawer from "./MobileDrawer";
import SiteFooter from "./SiteFooter";
import BrandLogo from "./BrandLogo";
import TotpAccountGate from "@/components/auth/TotpAccountGate";

export default function SiteShell({ children }: { children: ReactNode }) {
  const x = useT2();
  const [drawer, setDrawer] = useState(false);
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";

  return (
    <div className="min-h-screen flex flex-col">
      {/* ---------------------------- Desktop header ---------------------------- */}
      <header className="hidden lg:block sticky top-0 z-40 bg-surface border-b border-line">
        <div className="container h-16 flex items-center gap-3">
          <BrandLogo size={40} />
          <SearchForm className="flex-1 min-w-0" />
          <div className="ml-auto" />
          <Suspense fallback={<div className="h-11 w-40" />}>
            <DesktopLinks />
          </Suspense>
          <Link
            href="/notifications"
            aria-label={x("বিজ্ঞপ্তি", "Notifications")}
            className="relative w-11 h-11 grid place-items-center rounded-[6px] hover:bg-surface2 shrink-0"
          >
            <Icon n="Bell" />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-bad" />
          </Link>
          {session && (
            <LinkBtn href="/post" icon="Plus" size="md" className="shrink-0">
              {x("পোস্ট করুন", "Post")}
            </LinkBtn>
          )}
          {isAdmin && (
            <LinkBtn
              href="/admin"
              icon="LayoutDashboard"
              size="md"
              v="secondary"
              className="shrink-0"
            >
              {x("অ্যাডমিন", "Admin")}
            </LinkBtn>
          )}
          <ProfileMenu />
        </div>
      </header>

      {/* ---------------------------- Mobile header ----------------------------- */}
      <header className="lg:hidden sticky top-0 z-40 bg-surface border-b border-line">
        <div className="container h-14 flex items-center gap-2">
          <BrandLogo size={32} />
          <span className="flex-1" />
          <Link
            href="/listings"
            aria-label={x("খুঁজুন", "Search")}
            className="w-10 h-10 grid place-items-center rounded-[6px] hover:bg-surface2"
          >
            <Icon n="Search" s={20} />
          </Link>
          <Link
            href="/notifications"
            aria-label={x("বিজ্ঞপ্তি", "Notifications")}
            className="relative w-10 h-10 grid place-items-center rounded-[6px] hover:bg-surface2"
          >
            <Icon n="Bell" s={20} />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-bad" />
          </Link>
          <button
            type="button"
            aria-label={x("মেনু", "Menu")}
            onClick={() => setDrawer(true)}
            className="w-10 h-10 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer"
          >
            <Icon n="Menu" s={20} />
          </button>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* The public footer lives here, so every public screen in
          the shop layout gets it: home, listings, detail, profile,
          my listings, proposals, blog, support, safety and every
          module page. The bottom padding keeps the footer clear of
          the fixed mobile bottom nav. Admin pages use AdminShell
          (no public footer); login / onboarding keep their minimal
          layout without it. */}
      <div className="pb-20 lg:pb-0">
        <SiteFooter />
      </div>

      <TotpAccountGate />

      <Suspense fallback={<div className="lg:hidden h-16" />}>
        <MobileBottomNav />
      </Suspense>

      <MobileDrawer open={drawer} onClose={() => setDrawer(false)} />
    </div>
  );
}
