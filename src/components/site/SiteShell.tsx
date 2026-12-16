"use client";

import Link from "next/link";
import { Suspense, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useLang, useT2, num } from "@/lib/i18n";
import { Icon, LinkBtn, SkeletonBlock } from "@/components/ui";
import DesktopLinks from "./DesktopLinks";
import SearchForm from "./SearchForm";
import ProfileMenu from "./ProfileMenu";
import MobileBottomNav from "./MobileBottomNav";
import MobileDrawer from "./MobileDrawer";
import SiteFooter from "./SiteFooter";
import PushManager from "@/components/push/PushManager";
import BrandLogo from "./BrandLogo";
import MarqueeBar from "./MarqueeBar";
import DeletionRestoreBanner from "./DeletionRestoreBanner";
import CookieNotice from "./CookieNotice";
import SupportModal from "./SupportModal";
import TotpAccountGate from "@/components/auth/TotpAccountGate";
import { useAdminAccess } from "@/components/auth/useAdminAccess";

export default function SiteShell({ children }: { children: ReactNode }) {
  const x = useT2();
  const lang = useLang();
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = useAdminAccess();
  const { data: notificationData } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () =>
      apiGet<{ unread: number }>("/api/notifications?page=1").catch(() => null),
    enabled: Boolean(session?.user?.id),
    refetchInterval: 60_000,
  });
  const unread = notificationData?.unread ?? 0;
  const unreadBadge =
    unread > 0 ? (
      <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-bad text-bad-c text-[11px] font-bold grid place-items-center">
        {num(Math.min(unread, 99), lang)}
        {unread > 99 ? "+" : ""}
      </span>
    ) : null;

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <MarqueeBar />
      <DeletionRestoreBanner />
      {/* ---------------------------- Desktop header ---------------------------- */}
      <header className="hidden lg:block sticky top-0 z-40 bg-surface border-b border-line">
        <div className="container h-16 flex items-center gap-3">
          <BrandLogo size={40} />
          {pathname !== "/listings" && <SearchForm className="flex-1 min-w-0" />}
          <div className="ml-auto" />
          <Suspense
            fallback={
              <div
                className="flex h-11 items-center gap-2"
                aria-busy="true"
                aria-label={x("মেনু লোড হচ্ছে", "Loading menu")}
              >
                {[64, 72, 56, 72, 88].map((w) => (
                  <SkeletonBlock
                    key={w}
                    className="h-9 rounded-md"
                    style={{ width: w }}
                  />
                ))}
              </div>
            }
          >
            <DesktopLinks />
          </Suspense>
          <Link
            href="/notifications"
            aria-label={x("বিজ্ঞপ্তি", "Notifications")}
            className="relative w-11 h-11 grid place-items-center rounded-[6px] hover:bg-surface2 shrink-0"
          >
            <Icon n="Bell" />
            {unreadBadge}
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
            {unreadBadge}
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
      <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <SiteFooter />
      </div>

      <CookieNotice />
      <SupportModal />

      <TotpAccountGate />

      <Suspense
        fallback={
          <div
            className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(4rem+env(safe-area-inset-bottom))] grid-cols-5 items-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
            aria-busy="true"
            aria-label={x("নিচের মেনু লোড হচ্ছে", "Loading bottom menu")}
          >
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="grid justify-items-center gap-1.5" aria-hidden>
                <SkeletonBlock className="h-6 w-6 rounded-md" />
                <SkeletonBlock className="h-3 w-10" />
              </div>
            ))}
          </div>
        }
      >
        <MobileBottomNav />
        <PushManager />
      </Suspense>

      <MobileDrawer open={drawer} onClose={() => setDrawer(false)} />
    </div>
  );
}
