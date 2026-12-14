// HatBodol — mobile drawer, driven by the real session.
// Signed-out visitors see a login card; signed-in users see their
// name, email and phone-verified status, and a real sign-out. The
// Admin link only shows for ADMIN / SUPER_ADMIN.

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { logoutToHome } from "@/lib/logout";
import { useT2 } from "@/lib/i18n";
import {
  Avatar,
  Badge,
  Icon,
  LangToggle,
  LinkBtn,
  ThemeSwitcher,
  PhoneVerifiedBadge,
} from "@/components/ui";
import { ACCOUNT, MODULES, NAV } from "./nav-config";
import { useIsActive } from "./useIsActive";
import { isModuleOn, useModules } from "@/lib/modules-client";
import BrandLogo from "./BrandLogo";
import { useDrawerMount } from "@/components/ui/use-overlay";
import { useAdminAccess } from "@/components/auth/useAdminAccess";

export default function MobileDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const x = useT2();
  const router = useRouter();
  const isActive = useIsActive();
  const { data: session } = useSession();
  const [q, setQ] = useState("");
  // Same module gating as the desktop nav dropdown: module entries
  // appear only when their flag is ON, so the drawer never leaks an
  // OFF module.
  const isAdmin = useAdminAccess();
  const modules = useModules();
  // Slide in AND out: stays mounted during exit, backdrop
  // fades, Escape closes, body scroll locks without jump.
  const { mounted, visible } = useDrawerMount(open, onClose);
  const visibleModules = MODULES.filter(
    (m) => !m.module || isModuleOn(modules, m.module),
  );

  if (!mounted) return null;

  const user = session?.user as
    | {
        name?: string | null;
        email?: string | null;
        image?: string | null;
        firstName?: string | null;
        role?: string;
        phoneVerified?: boolean;
      }
    | undefined;
  const signedIn = Boolean(user);
  const displayName = user?.firstName || user?.name || "?";
  const photo = user?.image ?? null;
  const accountLinks = ACCOUNT.filter((l) => l.href !== "/admin" || isAdmin);

  const goSearch = () => {
    router.push(
      q.trim() ? `/listings?q=${encodeURIComponent(q.trim())}` : "/listings",
    );
    onClose();
  };

  const handleLogout = () => {
    onClose();
    void logoutToHome();
  };

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={onClose}
        className={`backdrop-fade absolute inset-0 bg-black/50 ${visible ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`drawer-panel absolute inset-y-0 left-0 flex w-[min(86%,20rem)] flex-col border-r border-line bg-surface shadow-xl ${visible ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-line shrink-0">
          <BrandLogo size={34} />
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={onClose}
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
                onClick={onClose}
                className={`min-h-11 px-3 rounded-[6px] flex items-center gap-3 text-[15px] ${
                  isActive(n.href)
                    ? "bg-accent-s text-accent font-semibold"
                    : "hover:bg-surface2"
                }`}
              >
                <Icon n={n.icon} s={18} />
                <span className="flex-1">{x(n.label[0], n.label[1])}</span>
              </Link>
            ))}
          </nav>

          <div className="border-t border-line pt-2 grid gap-0.5">
            <div className="px-3 text-[12px] font-semibold text-muted uppercase tracking-wide">
              {x("মডিউল", "Modules")}
            </div>
            {visibleModules.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                onClick={onClose}
                className={`min-h-11 px-3 rounded-[6px] flex items-center gap-3 text-[15px] ${
                  isActive(m.href)
                    ? "bg-accent-s text-accent font-semibold"
                    : "hover:bg-surface2"
                }`}
              >
                <Icon n={m.icon} s={18} />
                <span className="flex-1">{x(m.label[0], m.label[1])}</span>
              </Link>
            ))}
          </div>

          <div className="border-t border-line pt-2 grid gap-0.5">
            <div className="px-3 text-[12px] font-semibold text-muted uppercase tracking-wide">
              {x("আমার", "My account")}
            </div>
            {accountLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={onClose}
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
                <Avatar n={displayName} s={36} img={photo} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[14px] truncate">
                    {displayName}
                  </div>
                  <div className="text-[12px] text-muted truncate">
                    {user?.email ?? ""}
                  </div>
                </div>
                <PhoneVerifiedBadge verified={Boolean(user?.phoneVerified)} />
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-[6px] border border-line bg-surface font-semibold text-[15px] text-bad hover:bg-surface2 cursor-pointer"
              >
                <Icon n="LogOut" s={18} />
                {x("লগআউট", "Log out")}
              </button>
            </>
          ) : (
            <>
              <Badge t="acc" icon="Sparkles">
                {x("হাতবদলে স্বাগতম", "Welcome to HatBodol")}
              </Badge>
              <LinkBtn href="/login" icon="LogIn" full onClick={onClose}>
                {x("গুগল দিয়ে লগইন", "Continue with Google")}
              </LinkBtn>
              <Link
                href="/listings"
                onClick={onClose}
                className="text-center text-[14px] text-accent underline"
              >
                {x("লগইন ছাড়াই ঘুরে দেখুন", "Browse without login")}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
