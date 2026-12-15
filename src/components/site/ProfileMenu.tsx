// HatBodol — header profile menu, driven by the real session.
// Signed-out visitors see a login card; signed-in users see their
// name, email and phone-verified status, their account links, and a
// real sign-out. The Admin link only shows for ADMIN / SUPER_ADMIN.

"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { logoutToHome } from "@/lib/logout";
import { useT2 } from "@/lib/i18n";
import {
  Avatar,
  Icon,
  LangToggle,
  LinkBtn,
  ThemeSwitcher,
  PhoneVerifiedBadge,
  SkeletonBlock,
} from "@/components/ui";
import { ACCOUNT } from "./nav-config";
import { MenuItem, useHoverMenu } from "./HoverMenu";
import { useAdminAccess } from "@/components/auth/useAdminAccess";

export default function ProfileMenu() {
  const x = useT2();
  const { data: session, status } = useSession();
  const { open, mounted, visible, setOpen, show, hideSoon } = useHoverMenu();
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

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
  const isAdmin = useAdminAccess();
  const accountLinks = ACCOUNT.filter(
    (l) => l.href !== "/admin" || isAdmin,
  );

  const handleLogout = () => {
    close();
    void logoutToHome();
  };

  if (status === "loading") {
    return (
      <div
        className="flex h-11 shrink-0 items-center gap-1 rounded-full border border-line pl-1 pr-2"
        aria-busy="true"
        aria-label={x("অ্যাকাউন্ট লোড হচ্ছে", "Loading account")}
      >
        <SkeletonBlock className="h-9 w-9 rounded-full" />
        <SkeletonBlock className="h-4 w-4 rounded" />
      </div>
    );
  }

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
        <Avatar n={displayName} img={photo} />
        <Icon n="ChevronDown" s={16} c="text-muted" />
      </button>

      {mounted && (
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
            className={`${visible ? "panel-enter" : "panel-exit"} absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] sm:w-96 max-h-[80vh] overflow-y-auto bg-surface border border-line rounded-xl shadow-xl p-2`}
          >
            {signedIn ? (
              <>
                <div className="flex items-center gap-3 p-2">
                  <Avatar n={displayName} s={44} img={photo} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[15px] break-words">
                      {displayName}
                    </div>
                    <div className="text-[12px] text-muted break-all">
                      {user?.email ?? ""}
                    </div>
                  </div>
                  <PhoneVerifiedBadge verified={Boolean(user?.phoneVerified)} />
                </div>
                <div className="grid gap-0.5 py-1 border-t border-line mt-1">
                  {accountLinks.map((l) => (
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
                  <div className="grid gap-1.5">
                    <span className="text-[12px] font-semibold text-muted uppercase tracking-wide">
                      {x("ভাষা", "Language")}
                    </span>
                    <LangToggle full />
                  </div>
                  <div className="grid gap-1.5">
                    <span className="text-[12px] font-semibold text-muted uppercase tracking-wide">
                      {x("থিম", "Theme")}
                    </span>
                    <ThemeSwitcher full />
                  </div>
                </div>

                <div className="border-t border-line mt-2 pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full h-10 px-3 rounded-[6px] flex items-center gap-3 text-[14px] text-bad hover:bg-surface2 cursor-pointer"
                  >
                    <Icon n="LogOut" s={17} />
                    <span className="flex-1 text-left">
                      {x("লগআউট", "Log out")}
                    </span>
                  </button>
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

                <div className="border-t border-line pt-2 grid gap-2.5">
                  <div className="grid gap-1.5">
                    <span className="text-[12px] font-semibold text-muted uppercase tracking-wide">
                      {x("ভাষা", "Language")}
                    </span>
                    <LangToggle full />
                  </div>
                  <div className="grid gap-1.5">
                    <span className="text-[12px] font-semibold text-muted uppercase tracking-wide">
                      {x("থিম", "Theme")}
                    </span>
                    <ThemeSwitcher full />
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
