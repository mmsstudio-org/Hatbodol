"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { useSession } from "next-auth/react";
import { useT2, useLang, num } from "@/lib/i18n";
import { Avatar, Icon, LangToggle, ThemeSwitcher, SkeletonBlock, SkeletonDashboard } from "@/components/ui";
import BrandLogo from "@/components/site/BrandLogo";
import {
  effectivePermissions,
  type AppRole,
  type PermissionKey,
} from "@/lib/permissions";

// Sidebar entries carry the permission their section needs. The
// shell hides entries the user does not have (primary role +
// dynamic-role grants from /api/auth/totp/status). Documentation
// and Site Settings therefore stay invisible to a plain Admin and
// appear only for the Super Admin or a granted role. MCP Keys and
// Roles are Super Admin only and never grantable.
export const ADMIN_NAV: {
  href: string;
  icon: string;
  label: [string, string];
  badge?: number;
  superOnly?: boolean;
  permission?: PermissionKey | PermissionKey[];
}[] = [
  { href: "/admin", icon: "LayoutDashboard", label: ["ড্যাশবোর্ড", "Dashboard"], permission: "admin.dashboard" },
  { href: "/admin/review", icon: "ClipboardCheck", label: ["পর্যালোচনা", "Review"], permission: "admin.review" },
  { href: "/admin/reports", icon: "Flag", label: ["রিপোর্ট", "Reports"], permission: "admin.reports" },
  { href: "/admin/users", icon: "Users", label: ["ব্যবহারকারী", "Users"], permission: "admin.users" },
  { href: "/admin/listings", icon: "BookOpen", label: ["বিজ্ঞাপন", "Listings"], permission: "admin.listings" },
  { href: "/admin/blog", icon: "Newspaper", label: ["ব্লগ", "Blog"], permission: "admin.blog" },
  { href: "/admin/gallery", icon: "Images", label: ["গ্যালারি", "Gallery"], permission: "admin.gallery" },
  { href: "/admin/new-books", icon: "BookPlus", label: ["নতুন বই", "New Books"], permission: "admin.new_books" },
  { href: "/admin/donations", icon: "HandCoins", label: ["অনুদান", "Donations"], permission: "admin.donations" },
  { href: "/admin/limits", icon: "SlidersHorizontal", label: ["সীমা", "Limits"], permission: "admin.limits" },
  { href: "/admin/modules", icon: "ToggleRight", label: ["মডিউল", "Modules"], permission: "admin.modules" },
  { href: "/admin/areas", icon: "MapPinned", label: ["এলাকা", "Areas"], permission: "admin.areas" },
  { href: "/admin/roles", icon: "ShieldCheck", label: ["রোল", "Roles"], superOnly: true },
  { href: "/admin/mcp-keys", icon: "KeyRound", label: ["MCP Keys", "MCP Keys"], superOnly: true },
  {
    href: "/admin/settings",
    icon: "Settings",
    label: ["সাইট সেটিংস", "Site Settings"],
    permission: ["site_settings.basic", "site_settings.technical"],
  },
  { href: "/admin/audit", icon: "ScrollText", label: ["অডিট লগ", "Audit Log"], permission: "admin.audit" },
  { href: "/admin/docs", icon: "FileText", label: ["ডকুমেন্টেশন", "Docs"], permission: "documentation.view" },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const x = useT2();
  const lang = useLang();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // The MCP Keys link is Super Admin only. The role comes from the
  // session on the client, so the layout stays prerenderable; the
  // API still enforces 403 for anyone else.
  const { data: session, status } = useSession();
  const sessionRole = (session?.user as { role?: string } | undefined)
    ?.role as AppRole | undefined;
  const isSuperAdmin = sessionRole === "SUPER_ADMIN";
  // Effective permissions drive sidebar visibility. Start from the
  // primary role (no flicker for Admin / Super Admin), then the
  // status fetch replaces it with the real list including
  // dynamic-role grants.
  const [permissions, setPermissions] = useState<string[] | null>(null);
  const [canPanel, setCanPanel] = useState<boolean | null>(null);
  const visiblePermissions =
    permissions ?? effectivePermissions(sessionRole ?? null);
  // TOTP gate: no admin page renders until TOTP setup is done
  // (mandatory for everyone who can open the panel). Entering the
  // panel needs NO code any more (13 Dec 2026): the 15-minute
  // window gates sensitive actions only, and those ask through a
  // modal at the moment of the action. The admin APIs enforce the
  // setup server-side too (see src/lib/admin-guard.ts). A failed
  // status check fails open (the APIs still 403).
  const [gateOpen, setGateOpen] = useState(false);
  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated") {
      setGateOpen(true);
      return;
    }
    let cancelled = false;
    fetch("/api/auth/totp/status")
      .then((res) => {
        if (!res.ok) throw new Error("status failed");
        return res.json() as Promise<{
          panelNeedsSetup?: boolean;
          canPanel?: boolean;
          permissions?: string[];
        }>;
      })
      .then((d) => {
        if (cancelled) return;
        if (Array.isArray(d.permissions)) setPermissions(d.permissions);
        if (typeof d.canPanel === "boolean") setCanPanel(d.canPanel);
        if (d.panelNeedsSetup) {
          const next = encodeURIComponent(pathname);
          router.push(`/totp-setup?next=${next}`);
        } else {
          setGateOpen(true);
        }
      })
      .catch(() => {
        if (!cancelled) setGateOpen(true);
      });
    return () => {
      cancelled = true;
    };
  }, [status, router, pathname]);
  const active = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  // Mobile drawer gestures: swipe in from the left screen edge to
  // open, drag the panel left (or swipe) to close, Escape closes
  // too. Touch handlers never preventDefault, so page scrolling
  // keeps working; only a horizontal swipe starting at the very
  // left edge opens the drawer.
  const edgeStart = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open ]);

  const onRootTouchStart = (e: TouchEvent) => {
    if (open) return;
    const t = e.touches[0];
    if (t.clientX <= 24) {
      edgeStart.current = { x: t.clientX, y: t.clientY };
    }
  };
  const onRootTouchEnd = (e: TouchEvent) => {
    const s = edgeStart.current;
    edgeStart.current = null;
    if (!s || open) return;
    const t = e.changedTouches[0];
    if (t.clientX - s.x > 60 && Math.abs(t.clientY - s.y) < 50) {
      setOpen(true);
    }
  };
  const onPanelTouchStart = (e: TouchEvent) => {
    edgeStart.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
    setDragging(true);
  };
  const onPanelTouchMove = (e: TouchEvent) => {
    const s = edgeStart.current;
    if (!s) return;
    const dx = Math.min(0, e.touches[0].clientX - s.x);
    dragRef.current = dx;
    setDragX(dx);
  };
  const onPanelTouchEnd = () => {
    setDragging(false);
    if (dragRef.current < -80) setOpen(false);
    dragRef.current = 0;
    setDragX(0);
  };

  // The nav is the only scrolling part of the sidebar: header and
  // footer stay fixed while the nav list scrolls internally.
  const nav = (onClick?: () => void) => (
    <nav className="flex-1 min-h-0 overflow-y-auto p-1.5 pb-3 grid gap-0.5 content-start auto-rows-min [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {ADMIN_NAV.filter((n) => {
        if (n.superOnly) return isSuperAdmin;
        if (!n.permission) return true;
        const wanted = Array.isArray(n.permission)
          ? n.permission
          : [n.permission];
        return wanted.some((p) => visiblePermissions.includes(p));
      }).map((n) => (
        <Link
          key={n.href}
          href={n.href}
          onClick={onClick}
          className={`h-10 px-3 rounded-[6px] flex items-center gap-2.5 text-[13.5px] shrink-0 ${
            active(n.href)
              ? "bg-accent-s text-accent font-semibold"
              : "text-ink hover:bg-surface2"
          }`}
        >
          <Icon n={n.icon} s={18} />
          <span className="flex-1">{x(n.label[0], n.label[1])}</span>
          {n.badge !== undefined && (
            <span className="text-[11px] bg-bad text-bad-c rounded-full px-1.5 min-w-5 text-center">
              {lang === "bn" ? num(n.badge, "bn") : n.badge}
            </span>
          )}
        </Link>
      ))}
      {/* Scroll-end spacer: bottom padding on a scroll container is
          dropped by some browsers, which clipped the last item. */}
      <span aria-hidden className="h-2 shrink-0" />
    </nav>
  );

  if (!gateOpen) {
    return (
      <div
        className="min-h-screen flex bg-bg"
        aria-busy="true"
        aria-label={x("অ্যাডমিন প্যানেল লোড হচ্ছে", "Loading admin panel")}
      >
        <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex" aria-hidden>
          <div className="flex h-14 items-center gap-3 border-b border-line px-4">
            <SkeletonBlock className="h-9 w-9 rounded-lg" />
            <SkeletonBlock className="h-4 w-20" />
          </div>
          <div className="grid content-start gap-1.5 p-2">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="flex h-10 items-center gap-2.5 px-3">
                <SkeletonBlock className="h-5 w-5 rounded" />
                <SkeletonBlock className={`h-4 ${i % 3 === 0 ? "w-28" : "w-20"}`} />
              </div>
            ))}
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="border-b border-line bg-surface" aria-hidden>
            <div className="container flex h-14 items-center gap-3 lg:h-16">
              <SkeletonBlock className="h-10 w-10 rounded-md lg:hidden" />
              <SkeletonBlock className="h-6 w-44" />
              <span className="flex-1" />
              <SkeletonBlock className="h-10 w-24 rounded-full" />
              <SkeletonBlock className="h-10 w-10 rounded-full" />
            </div>
          </header>
          <main className="container py-4 md:py-6">
            <SkeletonDashboard label={x("অ্যাডমিন প্যানেল লোড হচ্ছে", "Loading admin panel")} />
          </main>
        </div>
      </div>
    );
  }

  if (status === "authenticated" && canPanel === false) {
    return (
      <div className="min-h-screen bg-bg grid place-items-center p-4">
        <div className="grid gap-2 text-center">
          <p className="font-serif font-bold text-[18px]">
            {x("প্রবেশাধিকার নেই", "No access")}
          </p>
          <p className="text-[14px] text-muted">
            {x(
              "প্রশাসন প্যানেলে ঢোকার অনুমতি আপনার নেই।",
              "You do not have permission to open the admin panel.",
            )}
          </p>
          <Link href="/" className="text-[14px] text-accent font-semibold">
            {x("মার্কেটপ্লেসে ফিরুন", "Back to marketplace")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex bg-bg"
      onTouchStart={onRootTouchStart}
      onTouchEnd={onRootTouchEnd}
    >
      {/* Desktop sidebar: fixed to the viewport (sticky, full
          height). Header and footer stay in place; only the nav
          list scrolls internally. */}
      <aside className="hidden lg:flex w-60 shrink-0 bg-surface border-r border-line flex-col lg:sticky lg:top-0 lg:h-screen">
        <div className="h-14 px-4 flex items-center gap-3 border-b border-line shrink-0">
          <BrandLogo size={36} />
          <span className="text-[11px] text-muted">
            {x("প্রশাসন", "Admin")}
          </span>
        </div>
        {nav()}
        <div className="shrink-0 p-2 border-t border-line grid gap-2">
          <Link
            href="/"
            className="h-9 px-3 rounded-[6px] flex items-center gap-2 text-[13px] hover:bg-surface2"
          >
            <Icon n="ArrowLeft" s={16} />
            {x("মার্কেটপ্লেসে ফিরুন", "Back to marketplace")}
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-surface border-b border-line">
          <div className="container h-14 lg:h-16 flex items-center gap-2">
            <button
              type="button"
              aria-label={x("মেনু", "Menu")}
              onClick={() => setOpen(true)}
              className="lg:hidden w-10 h-10 grid place-items-center rounded-[6px] hover:bg-surface2"
            >
              <Icon n="Menu" />
            </button>
            <div className="font-serif font-bold text-[16px] lg:text-[18px] flex-1 min-w-0 truncate">
              {x("প্রশাসন প্যানেল", "Admin Panel")}
            </div>
            <LangToggle />
            <div className="hidden sm:block shrink-0">
              <ThemeSwitcher />
            </div>
            <Link
              href="/profile"
              aria-label={x("আমার প্রোফাইল", "My profile")}
              title={session?.user?.name ?? undefined}
              className="w-11 h-11 grid place-items-center rounded-full shrink-0"
            >
              <Avatar
                n={session?.user?.name ?? x("প্রশাসক", "Admin")}
                img={session?.user?.image}
                s={36}
              />
            </Link>
          </div>
        </header>
        {/* overflow-x-clip, not hidden: hidden creates a scroll
            container and breaks position:sticky for everything
            inside main (docs TOC, settings index). Clip still
            prevents horizontal overflow. */}
        <main className="flex-1 overflow-x-clip">
          <div className="container py-4 lg:py-6">{children}</div>
        </main>
      </div>

      {/* Mobile drawer: slide-in panel, swipeable. Drag it left to
          close (it follows the finger), tap the backdrop, press
          Escape, or swipe in from the left screen edge to open. */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div
            className={`absolute inset-y-0 left-0 w-72 bg-surface border-r border-line shadow-xl flex flex-col ${
              dragging ? "" : "transition-transform duration-200"
            }`}
            style={
              dragX !== 0 ? { transform: `translateX(${dragX}px)` } : undefined
            }
            onTouchStart={onPanelTouchStart}
            onTouchMove={onPanelTouchMove}
            onTouchEnd={onPanelTouchEnd}
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-line shrink-0">
              <BrandLogo size={32} />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2"
              >
                <Icon n="X" s={20} />
              </button>
            </div>
            {nav(() => setOpen(false))}
            <div className="shrink-0 p-3 border-t border-line">
              <Link
                href="/"
                className="h-9 px-3 rounded-[6px] flex items-center gap-2 text-[13px] hover:bg-surface2"
              >
                <Icon n="ArrowLeft" s={16} />
                {x("মার্কেটপ্লেসে ফিরুন", "Back to marketplace")}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}