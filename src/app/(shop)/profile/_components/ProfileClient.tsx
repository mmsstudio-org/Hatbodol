// HatBodol — own profile with settings merged in (13 Dec 2026).
// One rich account page: identity header with stats, verification,
// quick links, favorites, then the settings sections under
// #settings (the old /settings route redirects here). Two
// independent column stacks on desktop so neither side leaves a
// void, one column on mobile. GET /api/profile is the real data.

"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { logoutToHome } from "@/lib/logout";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  Avatar,
  Badge,
  Empty,
  Icon,
  LinkBtn,
  ListingCard,
  PhoneVerifiedBadge,
} from "@/components/ui";
import { cardToL } from "@/lib/shop";
import type { ProfileResponse } from "./profile-types";
import ProfileSkeleton from "./ProfileSkeleton";
import PushSettingsCard from "./PushSettingsCard";
import {
  AppearanceCard,
  AreaCard,
  DangerZoneCard,
  ModulesCard,
  NotificationPrefsCard,
  PhoneCard,
} from "./SettingsSections";

class ProfileError extends Error {
  status: number;
  constructor(status: number) {
    super(`profile ${status}`);
    this.status = status;
  }
}

async function fetchProfile(): Promise<ProfileResponse> {
  const res = await fetch("/api/profile");
  if (!res.ok) throw new ProfileError(res.status);
  return (await res.json()) as ProfileResponse;
}

export default function ProfileClient() {
  const x = useT2();
  const lang = useLang();
  const { data, isPending: loading, isError, error, refetch } = useQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
  });

  // Deep links like /profile#settings or /profile#settings-phone:
  // the target only exists after the data loads, so scroll once the
  // page is rendered instead of relying on the browser's jump.
  const scrolledToHash = useRef(false);
  useEffect(() => {
    if (!data || scrolledToHash.current) return;
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    scrolledToHash.current = true;
    document.getElementById(hash)?.scrollIntoView({ block: "start" });
  }, [data]);

  if (loading) {
    return (
      <div className="container py-4 md:py-6">
        <ProfileSkeleton label={x("প্রোফাইল লোড হচ্ছে", "Loading profile")} />
      </div>
    );
  }

  if (isError || !data) {
    const status = error instanceof ProfileError ? error.status : 0;
    const signedOut = status === 401 || status === 404;
    return (
      <div className="container py-4 md:py-6">
        <div className="grid gap-4 justify-items-center text-center py-16">
          <h1 className="font-serif font-bold text-[22px]">
            {signedOut
              ? x("আগে সাইন ইন করুন", "Sign in first")
              : x("প্রোফাইল লোড হয়নি", "Profile did not load")}
          </h1>
          <p className="text-[14px] text-muted">
            {signedOut
              ? x(
                  "প্রোফাইল ও সেটিংস দেখতে সাইন ইন করা থাকতে হবে।",
                  "You need to be signed in to see your profile and settings.",
                )
              : x(
                  "কিছু ভুল হয়েছে। আবার চেষ্টা করুন।",
                  "Something went wrong. Please try again.",
                )}
          </p>
          {signedOut ? (
            <LinkBtn href="/login" icon="LogIn">
              {x("সাইন ইন", "Sign in")}
            </LinkBtn>
          ) : (
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold cursor-pointer"
            >
              <Icon n="RotateCcw" s={18} />
              {x("আবার চেষ্টা করুন", "Try again")}
            </button>
          )}
        </div>
      </div>
    );
  }

  const u = data.user;
  const display = u.firstName ?? u.name ?? x("ব্যবহারকারী", "User");
  const areaName =
    lang === "bn" ? (u.areaBn ?? u.areaEn) : (u.areaEn ?? u.areaBn);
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
    {
      key: "phone",
      label: ["ফোন যাচাই", "Phone verification"],
      done: u.phoneVerified,
      hint: u.phoneVerified
        ? ["সম্পন্ন", "Done"]
        : u.phone
          ? ["SMS কোড দিয়ে যাচাই করুন", "Verify with an SMS code"]
          : ["ফোন নম্বর যোগ করুন", "Add a phone number"],
      href: u.phoneVerified ? undefined : "#settings-phone",
    },
  ];
  const verifiedCount = verification.filter((v) => v.done).length;

  const stats: [string, number][] = [
    [x("সক্রিয় বিজ্ঞাপন", "Active listings"), data.stats.activeListings],
    [x("নিশ্চিত লেনদেন", "Confirmed"), data.stats.confirmedDeals],
    [x("বিক্রি", "Sold"), data.stats.sold],
    [x("কেনা", "Bought"), data.stats.bought],
  ];

  const quickLinks: { href: string; icon: string; label: [string, string] }[] = [
    { href: "/my-listings", icon: "BookMarked", label: ["আমার বিজ্ঞাপন", "My listings"] },
    { href: "/proposals", icon: "Handshake", label: ["প্রস্তাব", "Proposals"] },
    { href: "/notifications", icon: "Bell", label: ["নোটিফিকেশন", "Notifications"] },
  ];

  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-5">
        {/* Identity header */}
        <section className="bg-surface border border-line rounded-lg p-4 sm:p-5">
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
                      : x("প্রশাসক", "Admin")}
                  </Badge>
                )}
                {u.supporter && (
                  <Badge t="warn" icon="Heart">
                    {x("সহায়ক", "Supporter")}
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link
                href="#settings"
                className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] border border-line font-semibold hover:bg-surface2"
              >
                <Icon n="Settings" s={18} />
                {x("সেটিংস", "Settings")}
              </Link>
              <button
                type="button"
                onClick={() => void logoutToHome()}
                className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] border border-line text-bad font-semibold hover:bg-surface2 cursor-pointer"
              >
                <Icon n="LogOut" s={18} />
                {x("লগআউট", "Log out")}
              </button>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-lg bg-surface2 p-3 text-center">
                <div className="font-serif font-bold text-[24px]">
                  {num(value, lang)}
                </div>
                <div className="text-[12px] text-muted">{label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Verification and quick links */}
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <section
            className="bg-surface border border-line rounded-lg p-4 grid gap-3"
            aria-labelledby="profile-verification"
          >
            <h2 id="profile-verification" className="font-bold">
              {x("যাচাই", "Verification")}
            </h2>
            {verification.map((v) => (
              <div key={v.key} className="flex items-center gap-2 text-[14px]">
                <Icon
                  n={v.done ? "CircleCheck" : "Circle"}
                  c={v.done ? "text-accent" : "text-muted"}
                />
                <span className="flex-1 min-w-0 truncate">
                  {x(v.label[0], v.label[1])}
                </span>
                {v.done || !v.href ? (
                  <span className="text-muted shrink-0">
                    {x(v.hint[0], v.hint[1])}
                  </span>
                ) : (
                  <Link
                    href={v.href}
                    className="inline-flex items-center h-9 px-3 rounded-[6px] border border-line bg-surface text-[13px] font-semibold hover:bg-surface2 shrink-0"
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
            className="bg-surface border border-line rounded-lg p-4 grid gap-1"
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
                <span className="flex-1">{x(l.label[0], l.label[1])}</span>
                <Icon n="ChevronRight" s={16} c="text-muted" />
              </Link>
            ))}
          </nav>
        </div>

        {/* Favorites */}
        <section aria-labelledby="profile-favorites">
          <h2 id="profile-favorites" className="font-bold text-[18px] mb-3">
            {x("প্রিয় তালিকা", "Favorites")}
          </h2>
          {data.favorites.length === 0 ? (
            <Empty
              icon="Heart"
              title={x("এখনো কিছু পছন্দ করা হয়নি", "Nothing favorited yet")}
              text={x(
                "পছন্দের বইয়ে হার্ট চাপলে সেগুলো এখানে জমা হবে।",
                "Tap the heart on books you like and they will collect here.",
              )}
              action={
                <LinkBtn href="/listings" icon="BookOpen">
                  {x("বই দেখুন", "Browse books")}
                </LinkBtn>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
              {data.favorites.map((l) => (
                <ListingCard
                  key={l.id}
                  d={cardToL(l)}
                  fav
                  href={`/listing/${l.slug}`}
                />
              ))}
            </div>
          )}
        </section>

        {/* Settings, merged into the profile */}
        <h2
          id="settings"
          className="font-serif font-bold text-[24px] md:text-[28px] scroll-mt-24"
        >
          {x("সেটিংস", "Settings")}
        </h2>
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <div className="grid gap-5 content-start">
            <AreaCard user={u} />
            <PhoneCard />
            <ModulesCard />
          </div>
          <div className="grid gap-5 content-start">
            <AppearanceCard />
            <NotificationPrefsCard initial={data.notify} />
            <PushSettingsCard />
            <DangerZoneCard />
          </div>
        </div>
      </div>
    </div>
  );
}
