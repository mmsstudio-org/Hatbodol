// HatBadal — own profile with settings merged in (13 Dec 2026).
// One rich account page: identity header with stats, verification,
// quick links (favorites live on their own /favorites page), then
// the settings sections under
// #settings (the old /settings route redirects here). Two
// independent column stacks on desktop so neither side leaves a
// void, one column on mobile. GET /api/profile is the real data.

"use client";

import { useEffect, useRef } from "react";
import { formatLocation } from "@/lib/location-display";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { logoutToHome } from "@/lib/logout";
import { openSupport } from "@/components/site/SupportModal";
import { ApiError, apiGet } from "@/lib/api";
import SignInRequired from "@/components/auth/SignInRequired";
import { num, useLang, useT2 } from "@/lib/i18n";
import { scrollToId } from "@/lib/scroll";
import {
  Avatar,
  Badge,
  Icon,
  PhoneVerifiedBadge,
} from "@/components/ui";
import type { ProfileResponse } from "./profile-types";
import ProfileSkeleton from "./ProfileSkeleton";
import PushSettingsCard from "./PushSettingsCard";
import TutorProfileCard from "./TutorProfileCard";
import {
  AppearanceCard,
  DisplayNameCard,
  AreaCard,
  DangerZoneCard,
  ModulesCard,
  NotificationPrefsCard,
  PhoneCard,
  TwoFactorCard,
} from "./SettingsSections";


export default function ProfileClient() {
  const x = useT2();
  const lang = useLang();
  const { data, isPending: loading, isError, error, refetch } = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiGet<ProfileResponse>("/api/profile"),
  });

  // Deep links like /profile#settings or /profile#settings-phone:
  // the target only exists after the data loads, so scroll once the
  // page is rendered instead of relying on the browser's jump.
  // Same-page anchor buttons must scroll on every click. A plain
  // href="#settings" does nothing once the hash is already in the
  // URL (the user scrolled back up and clicks again), so handle the
  // click directly and keep the hash in the URL by hand.
  const goToSection =
    (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      window.history.replaceState(null, "", `#${id}`);
      scrollToId(id);
    };
  const scrolledToHash = useRef(false);
  useEffect(() => {
    if (!data || scrolledToHash.current) return;
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    scrolledToHash.current = true;
    scrollToId(hash);
  }, [data]);

  if (loading) {
    return (
      <div className="container py-4 md:py-6">
        <ProfileSkeleton label={x("প্রোফাইল লোড হচ্ছে", "Loading profile")} />
      </div>
    );
  }

  if (isError || !data) {
    const status = error instanceof ApiError ? error.status : 0;
    // 401 is a guest. 404 means the session user row is gone;
    // signing in again is the fix there too, retry is not.
    const signedOut = status === 401 || status === 404;
    return (
      <div className="container py-4 md:py-6">
        {signedOut ? (
          <SignInRequired
            nextPath="/profile"
            icon="User"
            text={[
              "প্রোফাইল ও সেটিংস দেখতে সাইন ইন করা থাকতে হবে।",
              "You need to be signed in to see your profile and settings.",
            ]}
          />
        ) : (
          <div className="grid gap-4 justify-items-center text-center py-16">
            <h1 className="font-serif font-bold text-[22px]">
              {x("প্রোফাইল লোড হয়নি", "Profile did not load")}
            </h1>
            <p className="text-[14px] text-muted">
              {x(
                "কিছু ভুল হয়েছে। আবার চেষ্টা করুন।",
                "Something went wrong. Please try again.",
              )}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold cursor-pointer"
            >
              <Icon n="RotateCcw" s={18} />
              {x("আবার চেষ্টা করুন", "Try again")}
            </button>
          </div>
        )}
      </div>
    );
  }

  const u = data.user;
  const display = u.name ?? u.firstName ?? x("ব্যবহারকারী", "User");
  const areaName = u.areaBn
    ? formatLocation(
        {
          areaBn: u.areaBn,
          areaEn: u.areaEn ?? u.areaBn,
          upazilaBn: u.upazilaBn ?? null,
          upazilaEn: u.upazilaEn ?? null,
          districtBn: u.districtBn ?? null,
          districtEn: u.districtEn ?? null,
        },
        lang,
        true,
      )
    : null;
  const memberSince = new Intl.DateTimeFormat(
    lang === "bn" ? "bn-BD" : "en-GB",
    { month: "long", year: "numeric" },
  ).format(new Date(u.createdAt));
  const isAdmin = u.role === "ADMIN" || u.role === "SUPER_ADMIN";

  const verification: {
    key: string;
    label: [string, string];
    done: boolean;
    hint: [string, string];
    href?: string;
  }[] = [
    {
      key: "google",
      label: ["গুগল অ্যাকাউন্ট", "Google account"],
      done: Boolean(u.email),
      hint: u.email
        ? ["সম্পন্ন", "Done"]
        : ["ইমেইল পাওয়া যায়নি", "No email on account"],
    },
    // Toggle OFF: a saved number is complete, no OTP is asked for.
    // Toggle ON: only a verified number counts as done.
    u.phoneVerificationRequired
      ? {
          key: "phone",
          label: ["ফোন যাচাই", "Phone verification"] as [string, string],
          done: u.phoneVerified,
          hint: (u.phoneVerified
            ? ["সম্পন্ন", "Done"]
            : u.phone
              ? ["SMS কোড দিয়ে যাচাই করুন", "Verify with an SMS code"]
              : ["ফোন নম্বর যোগ করুন", "Add a phone number"]) as [
            string,
            string,
          ],
          href: u.phoneVerified ? undefined : "#settings-phone",
        }
      : {
          key: "phone",
          label: ["ফোন নম্বর", "Phone number"] as [string, string],
          done: Boolean(u.phone),
          hint: (u.phone
            ? ["সম্পন্ন", "Done"]
            : ["ফোন নম্বর যোগ করুন", "Add a phone number"]) as [
            string,
            string,
          ],
          href: u.phone ? undefined : "#settings-phone",
        },
  ];
  const verifiedCount = verification.filter((v) => v.done).length;

  const stats: [string, number][] = [
    [x("সক্রিয় লিস্টিং", "Active listings"), data.stats.activeListings],
    [x("নিশ্চিত লেনদেন", "Confirmed"), data.stats.confirmedDeals],
    [x("বিক্রি", "Sold"), data.stats.sold],
    [x("কেনা", "Bought"), data.stats.bought],
  ];

  const quickLinks: { href: string; icon: string; label: [string, string] }[] = [
    { href: "/my-listings", icon: "BookMarked", label: ["আমার লিস্টিং", "My listings"] },
    { href: "/proposals", icon: "Handshake", label: ["প্রস্তাব", "Proposals"] },
    { href: "/notifications", icon: "Bell", label: ["নোটিফিকেশন", "Notifications"] },
    { href: "/favorites", icon: "Heart", label: ["প্রিয় তালিকা", "Favorites"] },
  ];

  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-5 min-w-0">
        {u.suspended && (
          <section
            className="rounded-lg border border-bad-b bg-bad-s p-4 grid gap-1"
            role="alert"
          >
            <h2 className="font-bold text-bad flex items-center gap-2">
              <Icon n="CircleAlert" s={18} />
              {x("আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে", "Your account is suspended")}
            </h2>
            {u.suspendedReason && (
              <p className="text-[14px]">
                {x("অ্যাডমিনের নোট: ", "Admin note: ")}
                {u.suspendedReason}
              </p>
            )}
            <p className="text-[13px] text-muted">
              {x(
                "বন্ধ থাকা অবস্থায় নতুন লিস্টিং দেওয়া বা প্রস্তাব পাঠানো যাবে না। আপনি সাইট দেখতে ও এই নোট পড়তে পারবেন।",
                "While suspended you cannot post listings or send proposals. You can still browse and read this note.",
              )}
            </p>
          </section>
        )}
        {/* Identity header */}
        <section className="bg-surface border border-line rounded-lg p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-start gap-4">
            <Avatar n={display} s={72} img={u.image} />
            <div className="flex-1 min-w-0">
              <h1
                className="font-serif font-bold text-[22px] leading-tight truncate"
                title={display}
              >
                {display}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1 min-w-0">
                  <Icon n="MapPin" s={14} />
                  <span className="truncate">
                    {areaName ?? x("এলাকা ঠিক করা হয়নি", "Area not set yet")}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Icon n="CalendarClock" s={14} />
                  {x(`সদস্য ${memberSince} থেকে`, `Member since ${memberSince}`)}
                </span>
              </div>
              <div className="flex gap-1.5 mt-2 flex-wrap">
                <PhoneVerifiedBadge verified={u.phoneVerified} />
                {isAdmin && (
                  <Badge t="acc" icon="ShieldCheck">
                    {u.role === "SUPER_ADMIN"
                      ? x("সুপার অ্যাডমিন", "Super Admin")
                      : x("অ্যাডমিন", "Admin")}
                  </Badge>
                )}
                {u.supporter && (
                  <Badge t="warn" icon="Heart">
                    {x("সহায়ক", "Supporter")}
                  </Badge>
                )}
              </div>
            </div>
            <div className="grid w-full grid-cols-2 sm:grid-cols-4 gap-2 lg:w-auto lg:shrink-0">
              <Link
                href="/favorites"
                className="inline-flex min-w-0 items-center justify-center gap-1.5 h-11 px-2 sm:px-4 rounded-[6px] border border-line text-[13px] sm:text-[15px] font-semibold hover:bg-surface2"
              >
                <Icon n="Heart" s={18} />
                <span className="truncate">{x("প্রিয় তালিকা", "Favorites")}</span>
                <span className="text-muted">({num(data.favoritesTotal, lang)})</span>
              </Link>
              <Link
                href="#settings"
                onClick={goToSection("settings")}
                className="inline-flex min-w-0 items-center justify-center gap-1.5 h-11 px-2 sm:px-4 rounded-[6px] border border-line text-[13px] sm:text-[15px] font-semibold hover:bg-surface2"
              >
                <Icon n="Settings" s={18} />
                <span className="truncate">{x("সেটিংস", "Settings")}</span>
              </Link>
              <button type="button" onClick={openSupport}
                className="inline-flex min-w-0 items-center justify-center gap-1.5 h-11 px-2 sm:px-4 rounded-[6px] border border-line text-[13px] sm:text-[15px] font-semibold hover:bg-surface2 cursor-pointer">
                <span className="truncate">{x("সাহায্য চাই", "Need help")}</span>
              </button>
              <button
                type="button"
                onClick={() => void logoutToHome()}
                className="inline-flex min-w-0 items-center justify-center gap-1.5 h-11 px-2 sm:px-4 rounded-[6px] border border-line text-bad text-[13px] sm:text-[15px] font-semibold hover:bg-surface2 cursor-pointer"
              >
                <Icon n="LogOut" s={18} />
                <span className="truncate">{x("লগআউট", "Log out")}</span>
              </button>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 min-w-0">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-lg bg-surface2 p-3 text-center min-w-0">
                <div className="font-serif font-bold text-[24px]">
                  {num(value, lang)}
                </div>
                <div className="text-[12px] text-muted break-words">{label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Verification and quick links */}
        <div className="grid gap-5 lg:grid-cols-2 lg:items-stretch min-w-0">
          <section
            className="bg-surface border border-line rounded-lg p-4 grid gap-3 content-start h-full min-w-0"
            aria-labelledby="profile-verification"
          >
            <h2 id="profile-verification" className="font-bold">
              {x("যাচাই", "Verification")}
            </h2>
            {verification.map((v) => (
              <div key={v.key} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] min-w-0">
                <Icon
                  n={v.done ? "CircleCheck" : "Circle"}
                  c={v.done ? "text-accent" : "text-muted"}
                />
                <span className="flex-1 min-w-0 break-words">
                  {x(v.label[0], v.label[1])}
                </span>
                {v.done || !v.href ? (
                  <span className="text-muted shrink-0 ml-auto">
                    {x(v.hint[0], v.hint[1])}
                  </span>
                ) : (
                  <Link
                    href={v.href}
                    onClick={goToSection(v.href.slice(1))}
                    className="inline-flex items-center min-h-9 px-3 py-1 rounded-[6px] border border-line bg-surface text-[13px] font-semibold hover:bg-surface2 shrink-0 ml-auto text-center"
                  >
                    {x(v.hint[0], v.hint[1])}
                  </Link>
                )}
              </div>
            ))}
            <div
              className="h-1.5 rounded-full bg-line"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={verification.length}
              aria-valuenow={verifiedCount}
              aria-label={x("যাচাইয়ের অগ্রগতি", "Verification progress")}
            >
              <div
                className="h-full bg-accent rounded-full"
                style={{
                  width: `${(verifiedCount / verification.length) * 100}%`,
                }}
              />
            </div>
          </section>

          <nav
            className="bg-surface border border-line rounded-lg p-4 grid gap-1 content-start h-full min-w-0"
            aria-labelledby="profile-quick-links"
          >
            <h2 id="profile-quick-links" className="font-bold mb-1">
              {x("দ্রুত লিংক", "Quick links")}
            </h2>
            {quickLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="min-h-11 px-2 rounded-[6px] flex items-center gap-3 text-[15px] hover:bg-surface2"
              >
                <Icon n={l.icon} s={18} c="text-accent" />
                <span className="flex-1 min-w-0 break-words">{x(l.label[0], l.label[1])}</span>
                <Icon n="ChevronRight" s={16} c="text-muted" />
              </Link>
            ))}
          </nav>
        </div>

        <TutorProfileCard />

        {/* Settings, merged into the profile */}
        <h2
          id="settings"
          className="font-serif font-bold text-[24px] md:text-[28px] scroll-mt-24"
        >
          {x("সেটিংস", "Settings")}
        </h2>
        {/* Masonry: cards pack by natural height, so neither
            column ends with a void under its last card. */}
        <div className="columns-1 lg:columns-2 gap-5 min-w-0">
          {[
            <DisplayNameCard key="name" user={u} />,
            <AreaCard key="area" user={u} />,
            <AppearanceCard key="appearance" />,
            <PhoneCard key="phone" />,
            <TwoFactorCard key="2fa" />,
            <NotificationPrefsCard key="notify" initial={data.notify} />,
            <ModulesCard key="modules" />,
            <PushSettingsCard key="push" />,
            <DangerZoneCard key="danger" />,
          ].map((card) => (
            <div key={card.key} className="mb-5 break-inside-avoid empty:hidden min-w-0">
              {card}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
