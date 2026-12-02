"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { ACCOUNT, NAV } from "./nav-config";
import { useIsActive } from "./useIsActive";

export default function MobileDrawer({
  open,
  onClose,
  signedIn,
  onLogout,
}: {
  open: boolean;
  onClose: () => void;
  signedIn: boolean;
  onLogout: () => void;
}) {
  const x = useT2();
  const router = useRouter();
  const isActive = useIsActive();
  const [q, setQ] = useState("");

  if (!open) return null;

  const goSearch = () => {
    router.push(
      q.trim() ? `/listings?q=${encodeURIComponent(q.trim())}` : "/listings",
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={onClose}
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
                  onLogout();
                  onClose();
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
