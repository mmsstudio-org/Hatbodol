"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Suspense,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useT2 } from "@/lib/i18n";
import {
  Avatar,
  Badge,
  Icon,
  LangToggle,
  LinkBtn,
  ThemeSwitcher,
  Verif,
} from "@/components/ui";

type Bi = [string, string];

const NAV: { href: string; icon: string; label: Bi; soon?: boolean }[] = [
  { href: "/", icon: "House", label: ["হোম", "Home"] },
  { href: "/listings", icon: "BookOpen", label: ["বই", "Books"] },
  { href: "/new-books", icon: "BookPlus", label: ["নতুন বই", "New Books"], soon: true },
];

const ACCOUNT: { href: string; icon: string; label: Bi }[] = [
  { href: "/profile", icon: "User", label: ["প্রোফাইল", "Profile"] },
  { href: "/my-listings", icon: "BookMarked", label: ["আমার বিজ্ঞাপন", "My Listings"] },
  { href: "/proposals", icon: "Handshake", label: ["প্রস্তাব", "Proposals"] },
  { href: "/settings", icon: "Settings", label: ["সেটিংস", "Settings"] },
  { href: "/safety", icon: "ShieldCheck", label: ["নিরাপত্তা", "Safety"] },
  { href: "/support", icon: "HandCoins", label: ["সহায়তা করুন", "Support"] },
  { href: "/admin", icon: "LayoutDashboard", label: ["প্রশাসন", "Admin"] },
];

const MOBILE_NAV: { href: string; icon: string; label: Bi }[] = [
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

/* ------------------------------ desktop nav ----------------------------- */

function DesktopLinks() {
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

function SearchForm({ className = "" }: { className?: string }) {
  const x = useT2();
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        router.push(
          q.trim() ? `/listings?q=${encodeURIComponent(q.trim())}` : "/listings",
        );
      }}
      className={`flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line focus-within:border-accent ${className}`}
    >
      <Icon n="Search" s={18} c="text-muted" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={x("বই, লেখক বা আইএসবিএন খুঁজুন", "Search books, authors")}
        className="flex-1 bg-transparent outline-none min-w-0 text-[15px] placeholder:text-muted"
      />
      {q && (
        <button
          type="button"
          aria-label={x("মুছুন", "Clear")}
          onClick={() => setQ("")}
          className="text-muted cursor-pointer"
        >
          <Icon n="X" s={16} />
        </button>
      )}
    </form>
  );
}

/* ------------------------------ menus ----------------------------------- */

function useHoverMenu() {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const show = () => {
    cancel();
    setOpen(true);
  };
  const hideSoon = () => {
    cancel();
    timer.current = setTimeout(() => setOpen(false), 160);
  };
  return { open, setOpen, show, hideSoon, cancel };
}

function MenuItem({
  href,
  icon,
  label,
  onClick,
  danger,
}: {
  href: string;
  icon: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`h-10 px-3 rounded-[6px] flex items-center gap-3 text-[14px] hover:bg-surface2 ${
        danger ? "text-bad" : "text-ink"
      }`}
    >
      <Icon n={icon} s={17} />
      <span className="flex-1">{label}</span>
    </Link>
  );
}

function ProfileMenu({
  signedIn,
  onLogout,
}: {
  signedIn: boolean;
  onLogout: () => void;
}) {
  const x = useT2();
  const { open, setOpen, show, hideSoon } = useHoverMenu();
  const close = () => setOpen(false);

  return (
    <div
      className="relative shrink-0"
      onMouseEnter={show}
      onMouseLeave={hideSoon}
    >
      <button
        type="button"
        aria-label={x("অ্যাকাউন্ট মেনু", "Account menu")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1 h-11 pl-1 pr-2 rounded-full border transition-colors cursor-pointer ${
          open ? "border-accent bg-accent-s" : "border-line hover:bg-surface2"
        }`}
      >
        <Avatar n={signedIn ? x("রাফি", "Rafi") : "?"} />
        <Icon n="ChevronDown" s={16} c="text-muted" />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={close}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div
            role="menu"
            onMouseEnter={show}
            onMouseLeave={hideSoon}
            className="absolute right-0 z-50 mt-2 w-72 max-h-[80vh] overflow-y-auto bg-surface border border-line rounded-xl shadow-xl p-2"
          >
            {signedIn ? (
              <>
                <div className="flex items-center gap-3 p-2">
                  <Avatar n={x("রাফি", "Rafi")} s={44} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[15px] truncate">
                      {x("রাফি", "Rafi")}
                    </div>
                    <div className="text-[12px] text-muted">
                      {x("বাউ ক্যাম্পাস, ময়মনসিংহ", "BAU Campus, Mymensingh")}
                    </div>
                  </div>
                  <Verif lv={1} />
                </div>
                <div className="grid gap-0.5 py-1 border-t border-line mt-1">
                  {ACCOUNT.map((l) => (
                    <MenuItem
                      key={l.href}
                      href={l.href}
                      icon={l.icon}
                      label={x(l.label[0], l.label[1])}
                      onClick={close}
                    />
                  ))}
                </div>

                <div className="border-t border-line mt-1 pt-2 px-2 grid gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-muted uppercase tracking-wide">
                      {x("ভাষা", "Language")}
                    </span>
                    <LangToggle />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-muted uppercase tracking-wide">
                      {x("থিম", "Theme")}
                    </span>
                    <ThemeSwitcher />
                  </div>
                </div>

                <div className="border-t border-line mt-2 pt-1">
                  <MenuItem
                    href="/login"
                    icon="LogIn"
                    label={x("লগআউট", "Log out")}
                    danger
                    onClick={() => {
                      close();
                      onLogout();
                    }}
                  />
                </div>
              </>
            ) : (
              <div className="p-2 grid gap-3">
                <div className="text-[15px] font-semibold">
                  {x("হাতবদলে স্বাগতম", "Welcome to HatBodol")}
                </div>
                <p className="text-[13px] text-muted">
                  {x(
                    "লগইন করে বই পোস্ট করুন ও প্রস্তাব পাঠান।",
                    "Log in to post books and send proposals.",
                  )}
                </p>
                <LinkBtn href="/login" icon="LogIn" full onClick={close}>
                  {x("গুগল দিয়ে লগইন", "Continue with Google")}
                </LinkBtn>
                <Link
                  href="/listings"
                  onClick={close}
                  className="text-center text-[14px] text-accent underline"
                >
                  {x("লগইন ছাড়াই ঘুরে দেখুন", "Browse without login")}
                </Link>
                <div className="flex items-center gap-1.5 text-[12px] text-muted">
                  <Icon n="ShieldCheck" s={14} c="text-accent" />
                  {x("কোনো অগ্রিম পেমেন্ট নেই", "No advance payment")}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------- shell --------------------------------- */

export default function SiteShell({ children }: { children: ReactNode }) {
  const x = useT2();
  const router = useRouter();
  const isActive = useIsActive();
  const [drawer, setDrawer] = useState(false);
  const [signedIn, setSignedIn] = useState(true);
  const [q, setQ] = useState("");

  const goSearch = () => {
    router.push(
      q.trim() ? `/listings?q=${encodeURIComponent(q.trim())}` : "/listings",
    );
    setDrawer(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* ---------------------------- Desktop header ---------------------------- */}
      <header className="hidden lg:block sticky top-0 z-40 bg-surface border-b border-line">
        <div className="container h-16 flex items-center gap-3">
          <Link
            href="/"
            className="font-serif font-bold text-[22px] text-accent flex items-center gap-2 shrink-0"
          >
            <Icon n="Repeat2" s={24} />
            {x("হাতবদল", "HatBodol")}
          </Link>
          <SearchForm className="flex-1 min-w-0 max-w-xl" />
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
          <LinkBtn href="/post" icon="Plus" size="md" className="shrink-0">
            {x("পোস্ট করুন", "Post")}
          </LinkBtn>
          <ProfileMenu signedIn={signedIn} onLogout={() => setSignedIn(false)} />
        </div>
      </header>

      {/* ---------------------------- Mobile header ----------------------------- */}
      <header className="lg:hidden sticky top-0 z-40 bg-surface border-b border-line">
        <div className="container h-14 flex items-center gap-2">
          <Link
            href="/"
            className="font-serif font-bold text-[18px] text-accent shrink-0"
          >
            {x("হাতবদল", "HatBodol")}
          </Link>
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

      <main className="flex-1 pb-20 lg:pb-0">{children}</main>

      <Suspense fallback={<div className="lg:hidden h-16" />}>
        <MobileBottomNav />
      </Suspense>

      {/* ------------------------------ Mobile drawer --------------------------- */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setDrawer(false)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="absolute inset-y-0 right-0 w-[86%] max-w-sm bg-surface border-l border-line shadow-xl flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-line shrink-0">
              <div className="font-serif font-bold text-accent flex items-center gap-2">
                <Icon n="Repeat2" s={20} />
                {x("হাতবদল", "HatBodol")}
              </div>
              <button
                type="button"
                aria-label={x("বন্ধ", "Close")}
                onClick={() => setDrawer(false)}
                className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer"
              >
                <Icon n="X" s={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 grid gap-3 content-start">
              <div className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line focus-within:border-accent">
                <Icon n="Search" s={18} c="text-muted" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && goSearch()}
                  placeholder={x("বই, লেখক খুঁজুন", "Search books, authors")}
                  className="flex-1 bg-transparent outline-none min-w-0 text-[15px] placeholder:text-muted"
                />
              </div>

              <nav className="grid gap-0.5">
                {NAV.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setDrawer(false)}
                    className={`min-h-11 px-3 rounded-[6px] flex items-center gap-3 text-[15px] ${
                      isActive(n.href)
                        ? "bg-accent-s text-accent font-semibold"
                        : "hover:bg-surface2"
                    }`}
                  >
                    <Icon n={n.icon} s={18} />
                    <span className="flex-1">{x(n.label[0], n.label[1])}</span>
                    {n.soon && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted bg-surface2 border border-line rounded-full px-1.5 leading-[18px]">
                        {x("শীঘ্রই", "Soon")}
                      </span>
                    )}
                  </Link>
                ))}
              </nav>

              <div className="border-t border-line pt-2 grid gap-0.5">
                <div className="px-3 text-[12px] font-semibold text-muted uppercase tracking-wide">
                  {x("আমার", "My account")}
                </div>
                {ACCOUNT.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setDrawer(false)}
                    className="min-h-11 px-3 rounded-[6px] flex items-center gap-3 text-[15px] hover:bg-surface2"
                  >
                    <Icon n={l.icon} s={18} />
                    <span className="flex-1">{x(l.label[0], l.label[1])}</span>
                  </Link>
                ))}
              </div>

              <div className="border-t border-line pt-3 grid gap-2">
                <div className="flex items-center justify-between gap-2 px-3">
                  <span className="text-[13px] font-medium">
                    {x("ভাষা", "Language")}
                  </span>
                  <LangToggle />
                </div>
                <div className="flex items-center justify-between gap-2 px-3">
                  <span className="text-[13px] font-medium">
                    {x("থিম", "Theme")}
                  </span>
                  <ThemeSwitcher />
                </div>
              </div>
            </div>

            <div className="p-3 border-t border-line grid gap-2 shrink-0">
              {signedIn ? (
                <>
                  <div className="flex items-center gap-2 px-1">
                    <Avatar n={x("রাফি", "Rafi")} s={36} />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-[14px] truncate">
                        {x("রাফি", "Rafi")}
                      </div>
                      <div className="text-[12px] text-muted">
                        {x("নিশ্চিত লেনদেন", "Confirmed deals")}: 7
                      </div>
                    </div>
                    <Verif lv={1} />
                  </div>
                  <LinkBtn
                    href="/login"
                    v="secondary"
                    icon="LogIn"
                    full
                    onClick={() => {
                      setSignedIn(false);
                      setDrawer(false);
                    }}
                  >
                    {x("লগআউট", "Log out")}
                  </LinkBtn>
                </>
              ) : (
                <>
                  <Badge t="acc" icon="Sparkles">
                    {x("হাতবদলে স্বাগতম", "Welcome to HatBodol")}
                  </Badge>
                  <LinkBtn href="/login" icon="LogIn" full onClick={() => setDrawer(false)}>
                    {x("গুগল দিয়ে লগইন", "Continue with Google")}
                  </LinkBtn>
                  <Link
                    href="/listings"
                    onClick={() => setDrawer(false)}
                    className="text-center text-[14px] text-accent underline"
                  >
                    {x("লগইন ছাড়াই ঘুরে দেখুন", "Browse without login")}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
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
