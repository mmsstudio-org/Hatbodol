// HatBodol — own profile, wired to the real database.
// GET /api/profile: real user row, phone-verified status,
// deal stats and favourites.

"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { signOut } from "next-auth/react";
import { useT2, useLang } from "@/lib/i18n";
import {
  Avatar,
  Badge,
  Icon,
  ListingCard,
  PhoneVerifiedBadge,
} from "@/components/ui";
import { cardToL, type ApiListingCard } from "@/lib/shop";

interface ProfileResponse {
  user: {
    id: string;
    name: string | null;
    firstName: string | null;
    email: string | null;
    image: string | null;
    phone: string | null;
    phoneVerified: boolean;
    role: string;
    supporter: boolean;
    confirmedDeals: number;
    createdAt: string;
    areaBn: string | null;
    areaEn: string | null;
  };
  stats: { confirmedDeals: number; sold: number; bought: number };
  weeklyPosts: { used: number; limit: number; left: number };
  favorites: ApiListingCard[];
}

export default function ProfileClient() {
  const x = useT2();
  const lang = useLang();
  const {
    data,
    isPending: loading,
    isError: loadError,
  } = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiGet<ProfileResponse>("/api/profile"),
  });

  if (loading) {
    return (
      <div className="container py-4 md:py-6">
        <p className="text-[14px] text-muted py-10 text-center">
          {x("লোড হচ্ছে", "Loading")}
        </p>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="container py-4 md:py-6">
        <div className="grid gap-4 justify-items-center text-center py-16">
          <h1 className="font-serif font-bold text-[22px]">
            {x("প্রোফাইল লোড হয়নি", "Profile did not load")}
          </h1>
          <Link
            href="/login"
            className="inline-flex items-center h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
          >
            {x("সাইন ইন", "Sign in")}
          </Link>
        </div>
      </div>
    );
  }

  const u = data.user;
  const display = u.firstName ?? u.name ?? x("ব্যবহারকারী", "User");
  const verification: {
    key: string;
    label: [string, string];
    done: boolean;
    hint: [string, string];
  }[] = [
    { key: "google", label: ["গুগল অ্যাকাউন্ট", "Google account"], done: true, hint: ["সম্পন্ন", "Done"] },
    {
      key: "phone",
      label: ["ফোন যাচাই", "Phone verification"],
      done: u.phoneVerified,
      hint: u.phoneVerified
        ? ["সম্পন্ন", "Done"]
        : ["ফোন নম্বর যোগ করুন", "Add a phone number"],
    },
  ];

  const stats: [string, number][] = [
    [x("নিশ্চিত লেনদেন", "Confirmed"), data.stats.confirmedDeals],
    [x("বিক্রি", "Sold"), data.stats.sold],
    [x("কেনা", "Bought"), data.stats.bought],
  ];

  const numBn = (v: number) =>
    lang === "bn"
      ? String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d])
      : String(v);

  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-5">
      <div className="bg-surface border border-line rounded-lg p-4 flex items-center gap-4">
        {u.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={u.image}
            alt={display}
            className="w-16 h-16 rounded-full object-cover"
          />
        ) : (
          <Avatar n={display} s={64} />
        )}
        <div className="flex-1 min-w-0">
          <div className="font-serif font-bold text-[20px]">{display}</div>
          <div className="text-[13px] text-muted">
            {u.areaBn ? x(u.areaBn, u.areaEn ?? "") : x("ময়মনসিংহ", "Mymensingh")}
          </div>
          <div className="flex gap-1 mt-1.5 flex-wrap">
            <PhoneVerifiedBadge verified={u.phoneVerified} />
            {u.supporter && (
              <Badge t="warn" icon="Heart">
                {x("সহায়ক", "Supporter")}
              </Badge>
            )}
          </div>
        </div>
        <div className="hidden sm:flex gap-2">
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] border border-line font-semibold"
          >
            <Icon n="Settings" s={18} />
            {x("সেটিংস", "Settings")}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {stats.map(([l, v]) => (
          <div
            key={l}
            className="bg-surface border border-line rounded-lg p-4 text-center"
          >
            <div className="font-serif font-bold text-[24px]">{numBn(v)}</div>
            <div className="text-[12px] text-muted">{l}</div>
          </div>
        ))}
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
        <div className="font-semibold">{x("যাচাই", "Verification")}</div>
        {verification.map((v) => (
          <div key={v.key} className="flex items-center gap-2 text-[14px]">
            <Icon
              n={v.done ? "CircleCheck" : "Circle"}
              c={v.done ? "text-accent" : "text-muted"}
            />
            <span className="flex-1">{x(v.label[0], v.label[1])}</span>
            {v.done ? (
              <span className="text-muted">{x(v.hint[0], v.hint[1])}</span>
            ) : (
              <Link
                href="/settings"
                className="inline-flex items-center h-9 px-3 rounded-[6px] border border-line bg-surface text-[13px] font-semibold hover:bg-surface2"
              >
                {x(v.hint[0], v.hint[1])}
              </Link>
            )}
          </div>
        ))}
        <div className="h-1.5 rounded-full bg-line">
          <div
            className="h-full bg-accent rounded-full"
            style={{ width: u.phoneVerified ? "100%" : "50%" }}
          />
        </div>
      </div>

      <div>
        <h2 className="font-semibold mb-3">{x("প্রিয় তালিকা", "Favorites")}</h2>
        {data.favorites.length === 0 ? (
          <p className="text-[14px] text-muted">
            {x("এখনো কিছু পছন্দ করা হয়নি।", "Nothing favourited yet.")}
          </p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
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
      </div>

      <div className="grid gap-2 sm:hidden">
        <Link
          href="/settings"
          className="inline-flex items-center justify-center gap-2 h-11 rounded-[6px] border border-line font-semibold"
        >
          <Icon n="Settings" s={18} />
          {x("সেটিংস", "Settings")}
        </Link>
      </div>

      <button
        type="button"
        onClick={() => void signOut({ callbackUrl: "/" })}
        className="inline-flex items-center justify-center gap-2 h-11 rounded-[6px] border border-line text-bad font-semibold cursor-pointer"
      >
        <Icon n="LogIn" s={18} />
        {x("লগআউট", "Log out")}
      </button>
      </div>
    </div>
  );
}
