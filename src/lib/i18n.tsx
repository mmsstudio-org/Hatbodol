"use client";

import { createContext, useContext } from "react";

export type Lang = "bn" | "en";

export const LangCtx = createContext<Lang>("bn");
export const SetLangCtx = createContext<(l: Lang) => void>(() => {});

export const useLang = () => useContext(LangCtx);
export const useSetLang = () => useContext(SetLangCtx);

const DIGITS = "০১২৩৪৫৬৭৮৯";

/** Render a number with the digit set of the active language. */
export const num = (s: string | number, l: Lang) =>
  l === "bn" ? String(s).replace(/\d/g, (d) => DIGITS[+d]) : String(s);

/** Convert Bengali digits in a canned string to English digits in EN mode. */
export const fix = (s: string, l: Lang) =>
  l === "en"
    ? s.replace(/[০-৯]/g, (d) => String(DIGITS.indexOf(d)))
    : s;

/** Copy collection: key -> [Bengali, English]. */
export const COPY = {
  post: ["পোস্ট করুন", "Post"],
  home: ["হোম", "Home"],
  search: ["খুঁজুন", "Search"],
  proposals: ["প্রস্তাব", "Proposals"],
  profile: ["প্রোফাইল", "Profile"],
  myListings: ["আমার বিজ্ঞাপন", "My Listings"],
  sendProposal: ["প্রস্তাব পাঠান", "Send Proposal"],
  notifications: ["বিজ্ঞপ্তি", "Notifications"],
  history: ["ইতিহাস", "History"],
  settings: ["সেটিংস", "Settings"],
  googleLogin: ["গুগল দিয়ে লগইন করুন", "Continue with Google"],
  browse: ["লগইন ছাড়াই ঘুরে দেখুন", "Browse without login"],
  loginLine: ["লাইব্রেরিতে ৫০০ টাকা, এখানে ১৮০০ টাকা", "Library price 500, here 1800"],
  reserve: ["রিজার্ভ করুন", "Reserve"],
  release: ["রিলিজ করুন", "Release"],
  sold: ["বিক্রি সম্পন্ন", "Mark as sold"],
  reactivate: ["আবার সক্রিয় করুন", "Reactivate"],
  support: ["হাতবদলকে সহায়তা করুন", "Support HatBodol"],
  noPhone: [
    "বর্ণনায় ফোন নম্বর বা ঠিকানা দেওয়া যাবে না",
    "No phone number or address in the description",
  ],
  noAdvance: ["অগ্রিম টাকা দেবেন না", "Do not pay in advance"],
  shareFriend: ["বন্ধুর সাথে শেয়ার করুন", "Share with a friend"],
  weekLeft: ["এই সপ্তাহে ৩/৫টি পোস্ট বাকি", "3/5 posts left this week"],
  off: ["৫৯% কম", "59% off"],
  reservedFor: ["অন্য কারো জন্য রিজার্ভ করা", "Reserved for someone else"],
  notify: ["রিলিজ হলে জানান", "Notify me if released"],
  review: [
    "পর্যালোচনায় আছে, ২৪ ঘণ্টার মধ্যে সক্রিয় হবে",
    "In review, goes active within 24 hours",
  ],
} as const;

export type K = keyof typeof COPY;

export const useT = () => {
  const l = useLang();
  return (k: K) => fix(COPY[k][l === "bn" ? 0 : 1], l);
};

/** Inline bilingual helper: x("বাংলা", "English"). */
export const useT2 = () => {
  const l = useLang();
  return (bn: string, en?: string) => fix(l === "bn" || !en ? bn : en, l);
};

// A few shared bilingual tuples used by dummy data.
export type Bi = [string, string];
export const useBi = () => {
  const l = useLang();
  return (b: Bi) => fix(l === "bn" ? b[0] : b[1], l);
};