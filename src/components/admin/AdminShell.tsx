"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { useSession } from "next-auth/react";
import { useT2, useLang, num } from "@/lib/i18n";
import { Avatar, Icon, LangToggle, ThemeSwitcher } from "@/components/ui";
import BrandLogo from "@/components/site/BrandLogo";

export const ADMIN_NAV: {
  href: string;
  icon: string;
  label: [string, string];
  badge?: number;
  superOnly?: boolean;
}[] = [
  { href: "/admin", icon: "LayoutDashboard", label: ["ড্যাশবোর্ড", "Dashboard"] },
  { href: "/admin/review", icon: "ClipboardCheck", label: ["পর্যালোচনা", "Review"] },
  { href: "/admin/reports", icon: "Flag", label: ["রিপোর্ট", "Reports"] },
  { href: "/admin/users", icon: "Users", label: ["ব্যবহারকারী", "Users"] },
  { href: "/admin/listings", icon: "BookOpen", label: ["বিজ্ঞাপন", "Listings"] },
  { href: "/admin/blog", icon: "Newspaper", label: ["ব্লগ", "Blog"] },
  { href: "/admin/new-books", icon: "BookPlus", label: ["নতুন বই", "New Books"] },
  { href: "/admin/donations", icon: "HandCoins", label: ["অনুদান", "Donations"] },
  { href: "/admin/limits", icon: "SlidersHorizontal", label: ["সীমা", "Limits"] },
  { href: "/admin/modules", icon: "ToggleRight", label: ["মডিউল", "Modules"] },
  { href: "/admin/areas", icon: "MapPinned", label: ["এলাকা", "Areas"] },
  { href: "/admin/mcp-keys", icon: "KeyRound", label: ["MCP Keys", "MCP Keys"], superOnly: true },
  { href: "/admin/settings", icon: "Settings", label: ["সাইট সেটিংস", "Site Settings"], superOnly: true },
  { href: "/admin/audit", icon: "ScrollText", label: ["অডিট লগ", "Audit Log"] },
  // Docs are readable by both Admin and Super Admin (no superOnly);
  // the API enforces the admin role server-side.
  { href: "/admin/docs", icon: "FileText", label: ["ডকুমেন্টেশন", "Docs"] },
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
  const isSuperAdmin =
    (session?.user as { role?: string } | undefined)?.role === "SUPER_ADMIN";
  // TOTP gate (Batch 2 Step 2): no admin page renders until TOTP is
  // set up, and a code is needed at each login before /admin. The
  // admin APIs enforce the setup server-side too (see
  // src/lib/admin-guard.ts); this keeps the shell from flashing
  // admin UI to someone who still has to set up or verify. A failed
  // status check fails open to the old behaviour (the APIs still 403).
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
          needsSetup?: boolean;
          needsChallenge?: boolean;
        }>;
      })
      .then((d) => {
        if (cancelled) return;
        const next = encodeURIComponent(pathname);
        if (d.needsSetup) {
          router.push(`/totp-setup?next=${next}`);
        } else if (d.needsChallenge) {
          router.push(`/totp-challenge?next=${next}`);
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
    <nav className="flex-1 min-h-0 overflow-y-auto p-2 grid gap-0.5 content-start">
      {ADMIN_NAV.filter((n) => !n.superOnly || isSuperAdmin).map((n) => (
        <Link
          key={n.href}
          href={n.href}
          onClick={onClick}
          className={`h-11 px-3 rounded-[6px] flex items-center gap-3 text-[14px] shrink-0 ${
            active(n.href)
              ? "bg-accent-s text-accent font-semibold"
              : "text-ink hover:bg-surface2"
          }`}
        >
          <Icon n={n.icon} s={18} />
          <span className="flex-1">{x(n.label[0], n.label[1])}</span>
          {n.badge !== undefined && (
            <span className="text-[11px] bg-bad text-white rounded-full px-1.5 min-w-5 text-center">
              {lang === "bn" ? num(n.badge, "bn") : n.badge}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );

  if (!gateOpen) {
    return (
      <div className="min-h-screen bg-bg grid place-items-center p-4">
        <p className="text-[14px] text-muted">
          {x("লোড হচ্ছে…", "Loading…")}
        </p>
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
        <div className="h-16 px-4 flex items-center gap-3 border-b border-line shrink-0">
          <BrandLogo size={36} />
          <span className="text-[11px] text-muted">
            {x("প্রশাসন", "Admin")}
          </span>
        </div>
        {nav()}
        <div className="shrink-0 p-3 border-t border-line grid gap-2">
          <Link
            href="/listings"
            className="h-10 px-3 rounded-[6px] flex items-center gap-2 text-[13px] hover:bg-surface2"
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
            <div className="font-serif font-bold text-[16px] lg:text-[18px] flex-1">
              {x("প্রশাসন প্যানেল", "Admin Panel")}
            </div>
            <LangToggle />
            <div className="hidden sm:block">
              <ThemeSwitcher />
            </div>
            <Avatar n={x("প্র", "A")} s={32} />
          </div>
        </header>
        <main className="flex-1 overflow-x-hidden">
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
            className="absolute inset-0 bg-ink/45"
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
                href="/listings"
                className="h-10 px-3 rounded-[6px] flex items-center gap-2 text-[13px] hover:bg-surface2"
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