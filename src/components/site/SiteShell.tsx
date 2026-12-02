"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { useT2 } from "@/lib/i18n";
import {
  Avatar,
  Icon,
  LangToggle,
  LinkBtn,
  ThemeSwitcher,
} from "@/components/ui";

const NAV: { href: string; label: [string, string]; soon?: boolean }[] = [
  { href: "/", label: ["হোম", "Home"] },
  { href: "/listings", label: ["বই", "Books"] },
  { href: "/new-books", label: ["নতুন বই", "New Books"], soon: true },
  { href: "/proposals", label: ["প্রস্তাব", "Proposals"] },
  { href: "/my-listings", label: ["আমার বিজ্ঞাপন", "My Listings"] },
];

const MOBILE_NAV: { href: string; icon: string; label: [string, string] }[] = [
  { href: "/", icon: "House", label: ["হোম", "Home"] },
  { href: "/listings", icon: "BookOpen", label: ["বই", "Books"] },
  { href: "/post", icon: "Plus", label: ["পোস্ট", "Post"] },
  { href: "/proposals", icon: "Handshake", label: ["প্রস্তাব", "Proposals"] },
  { href: "/profile", icon: "User", label: ["প্রোফাইল", "Profile"] },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function DesktopLinks() {
  const x = useT2();
  const isActive = useIsActive();
  return (
    <nav className="flex items-center text-[15px] gap-1 whitespace-nowrap">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={`px-3 h-11 grid place-items-center rounded-[6px] transition-colors ${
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

function MobileBottomNav() {
  const x = useT2();
  const isActive = useIsActive();
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-surface border-t border-line grid grid-cols-5 items-center">
      {MOBILE_NAV.map((n) =>
        n.icon === "Plus" ? (
          <Link key={n.href} href={n.href} className="grid justify-items-center -mt-5">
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

export default function SiteShell({ children }: { children: ReactNode }) {
  const x = useT2();
  const router = useRouter();
  const [q, setQ] = useState("");

  return (
    <div className="min-h-screen flex flex-col">
      {/* Desktop header */}
      <header className="hidden lg:flex sticky top-0 z-40 h-16 px-4 xl:px-6 bg-surface border-b border-line items-center gap-4">
        <Link
          href="/"
          className="font-serif font-bold text-[22px] text-accent flex items-center gap-2 shrink-0"
        >
          <Icon n="Repeat2" s={24} />
          {x("হাতবদল", "HatBodol")}
        </Link>
        <button
          type="button"
          className="hidden xl:inline-flex items-center gap-1 h-9 px-3 rounded-full border border-line bg-surface2 text-[13px] shrink-0 cursor-pointer"
        >
          <Icon n="MapPin" s={14} c="text-accent" />
          {x("ময়মনসিংহ > কাচিঝুলি", "Mymensingh > Kachijhuli")}
          <Icon n="ChevronDown" s={14} />
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            router.push(
              q.trim() ? `/listings?q=${encodeURIComponent(q.trim())}` : "/listings",
            );
          }}
          className="flex-1 max-w-xl flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line"
        >
          <Icon n="Search" s={18} c="text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={x("বই, লেখক বা আইএসবিএন খুঁজুন", "Search books, authors")}
            className="flex-1 bg-transparent outline-none min-w-0 text-[15px] placeholder:text-muted"
          />
        </form>
        <Suspense fallback={<div className="h-11 flex-1 max-w-xs" />}>
          <DesktopLinks />
        </Suspense>
        <Link
          href="/notifications"
          aria-label={x("বিজ্ঞপ্তি", "Notifications")}
          className="relative w-11 h-11 grid place-items-center rounded-[6px] hover:bg-surface2"
        >
          <Icon n="Bell" />
          <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-bad" />
        </Link>
        <LangToggle />
        <ThemeSwitcher />
        <LinkBtn href="/post" icon="Plus" size="md">
          {x("পোস্ট করুন", "Post")}
        </LinkBtn>
        <Link href="/profile" aria-label={x("প্রোফাইল", "Profile")}>
          <Avatar n={x("রাফি", "Rafi")} />
        </Link>
      </header>

      {/* Mobile header */}
      <header className="lg:hidden sticky top-0 z-40 h-14 px-3 bg-surface border-b border-line flex items-center gap-2">
        <Link
          href="/"
          className="font-serif font-bold text-[18px] text-accent shrink-0"
        >
          {x("হাতবদল", "HatBodol")}
        </Link>
        <span className="inline-flex items-center gap-1 h-9 px-2.5 rounded-full border border-line bg-surface2 text-[12px] flex-1 min-w-0">
          <Icon n="MapPin" s={13} c="text-accent" />
          <span className="truncate">
            {x("ময়মনসিংহ > কাচিঝুলি", "Mymensingh > Kachijhuli")}
          </span>
        </span>
        <Link
          href="/notifications"
          aria-label={x("বিজ্ঞপ্তি", "Notifications")}
          className="relative w-10 h-10 grid place-items-center rounded-[6px] hover:bg-surface2"
        >
          <Icon n="Bell" s={20} />
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-bad" />
        </Link>
        <LangToggle />
      </header>

      <main className="flex-1 pb-20 lg:pb-0">{children}</main>

      <Suspense fallback={<div className="lg:hidden h-16" />}>
        <MobileBottomNav />
      </Suspense>
    </div>
  );
}