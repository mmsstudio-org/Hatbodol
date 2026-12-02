"use client";

import Link from "next/link";
import { useT2 } from "@/lib/i18n";
import {
  Avatar,
  Icon,
  LangToggle,
  LinkBtn,
  ThemeSwitcher,
  Verif,
} from "@/components/ui";
import { ACCOUNT } from "./nav-config";
import { MenuItem, useHoverMenu } from "./HoverMenu";

export default function ProfileMenu({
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
