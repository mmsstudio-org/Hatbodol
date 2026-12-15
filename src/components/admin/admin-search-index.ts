// Site Settings sections for the global admin search. Ids match
// the `settings-<id>` anchors in AdminSettings; page says which
// of the three settings pages the card lives on, and segment
// decides which permission a result needs (basic vs technical),
// matching what that page itself would render for that user.

import type { SettingsPageId } from "@/lib/settings-pages";

export const SETTINGS_SEARCH_ENTRIES: {
  id: string;
  page: SettingsPageId;
  titleBn: string;
  titleEn: string;
  segment: "BASIC" | "TECHNICAL";
  keywords: string;
}[] = [
  { id: "identity", page: "site-info", titleBn: "সাইট পরিচয়", titleEn: "Site identity", segment: "BASIC", keywords: "site title name নাম শিরোনাম" },
  { id: "social", page: "site-info", titleBn: "সোশ্যাল ও যোগাযোগ", titleEn: "Social & contact", segment: "BASIC", keywords: "facebook youtube linkedin instagram telegram email contact" },
  { id: "colours", page: "site-info", titleBn: "রং", titleEn: "Colours", segment: "BASIC", keywords: "color colour accent background রঙ" },
  { id: "logo", page: "site-info", titleBn: "লোগো / ফেভিকন", titleEn: "Logo / Favicon", segment: "BASIC", keywords: "logo favicon brand" },
  { id: "proposals", page: "site-info", titleBn: "প্রস্তাব", titleEn: "Proposals", segment: "BASIC", keywords: "meetup প্রস্তাব সাক্ষাৎ" },
  { id: "sold-rules", page: "technical", titleBn: "বিক্রির নিয়ম", titleEn: "Sold rules", segment: "TECHNICAL", keywords: "sold delay revert window বিক্রি ফেরত" },
  { id: "donation-methods", page: "technical", titleBn: "অনুদানের মাধ্যম", titleEn: "Donation payment methods", segment: "TECHNICAL", keywords: "bkash nagad payment methods support অনুদান মাধ্যম" },
  { id: "tutors", page: "technical", titleBn: "টিউটর নিয়ম", titleEn: "Tutor rules", segment: "TECHNICAL", keywords: "tutor review sensitive verified টিউটর যাচাই নিয়ম" },
  { id: "donations", page: "site-info", titleBn: "ডোনেশন", titleEn: "Donations", segment: "BASIC", keywords: "bkash nagad payment methods support অনুদান" },
  { id: "payment-verification", page: "technical", titleBn: "পেমেন্ট ভেরিফিকেশন", titleEn: "Payment Verification", segment: "TECHNICAL", keywords: "trxid verify mms payment" },
  { id: "sms-gateway", page: "technical", titleBn: "SMS গেটওয়ে", titleEn: "SMS Gateway", segment: "TECHNICAL", keywords: "sms relay otp gateway" },
  { id: "telegram", page: "technical", titleBn: "টেলিগ্রাম", titleEn: "Telegram", segment: "TECHNICAL", keywords: "telegram bot webhook chat channel public url" },
  { id: "seo", page: "technical", titleBn: "SEO ও বিজ্ঞাপন", titleEn: "SEO & ads", segment: "TECHNICAL", keywords: "seo adsense ads.txt publisher" },
  { id: "analytics", page: "technical", titleBn: "অ্যানালিটিক্স", titleEn: "Analytics", segment: "TECHNICAL", keywords: "analytics performance firebase" },
  { id: "cleanup", page: "technical", titleBn: "পরিষ্কার", titleEn: "Cleanup", segment: "TECHNICAL", keywords: "cleanup retention delete orphan token image" },
  { id: "smtp", page: "technical", titleBn: "SMTP", titleEn: "SMTP", segment: "TECHNICAL", keywords: "smtp email mail server" },
  { id: "storage", page: "technical", titleBn: "স্টোরেজ", titleEn: "Storage", segment: "TECHNICAL", keywords: "storage upload s3 r2 neon image limit drive" },
  { id: "phone", page: "technical", titleBn: "ফোন", titleEn: "Phone", segment: "TECHNICAL", keywords: "phone verification otp limit ফোন" },
  { id: "twofa", page: "technical", titleBn: "দুই ধাপের যাচাইকরণ", titleEn: "Two-step verification", segment: "TECHNICAL", keywords: "2fa totp two factor" },
  { id: "profile-rules", page: "technical", titleBn: "প্রোফাইলের নিয়ম", titleEn: "Profile rules", segment: "TECHNICAL", keywords: "name area cooldown profile" },
  { id: "rate-limits", page: "technical", titleBn: "রেট লিমিট ও নিরাপত্তা", titleEn: "Rate limits & security", segment: "TECHNICAL", keywords: "rate limit security ddos" },
  { id: "remote-config", page: "technical", titleBn: "Remote Config ডকুমেন্টেশন", titleEn: "Remote Config docs", segment: "TECHNICAL", keywords: "remote config maintenance firebase" },
  { id: "copy-hero", page: "texts", titleBn: "হোমপেজ: হিরো ও পরিসংখ্যান", titleEn: "Homepage: hero & stats", segment: "BASIC", keywords: "hero headline badge stats হিরো শিরোনাম" },
  { id: "copy-features", page: "texts", titleBn: "হোমপেজ: সুবিধা", titleEn: "Homepage: features", segment: "BASIC", keywords: "features cards সুবিধা" },
  { id: "copy-how", page: "texts", titleBn: "হোমপেজ: কীভাবে কাজ করে", titleEn: "Homepage: how it works", segment: "BASIC", keywords: "how it works steps ধাপ" },
  { id: "copy-catalog", page: "texts", titleBn: "হোমপেজ: শ্রেণি ও বইয়ের তালিকা", titleEn: "Homepage: sections & listings", segment: "BASIC", keywords: "catalog categories listings শ্রেণি তালিকা" },
  { id: "copy-about", page: "texts", titleBn: "হোমপেজ: আমাদের সম্পর্কে", titleEn: "Homepage: about us", segment: "BASIC", keywords: "about mission সম্পর্কে" },
  { id: "copy-safety_home", page: "texts", titleBn: "হোমপেজ: নিরাপত্তা", titleEn: "Homepage: safety", segment: "BASIC", keywords: "safety নিরাপত্তা" },
  { id: "copy-promos", page: "texts", titleBn: "হোমপেজ: নতুন বই ও সহায়তা", titleEn: "Homepage: new books & support", segment: "BASIC", keywords: "promo new books support সহায়তা" },
  { id: "copy-footer", page: "texts", titleBn: "ফুটার", titleEn: "Footer", segment: "BASIC", keywords: "footer tagline copyright ফুটার" },
];

/** Admin sections outside Site Settings that global search should
 *  still find by their own name. Fee packages are edited only in
 *  the Tutors admin, never in Technical settings. */
export const EXTRA_SEARCH_ENTRIES: {
  id: string;
  href: string;
  titleBn: string;
  titleEn: string;
  hintBn: string;
  hintEn: string;
  icon: string;
  permission: string;
  keywords: string;
}[] = [
  {
    id: "tutor-fee-packages",
    href: "/admin/tutors?tab=packages",
    titleBn: "টিউটর ফি প্যাকেজ",
    titleEn: "Tutor fee packages",
    hintBn: "টিউটর অ্যাডমিন",
    hintEn: "Tutors admin",
    icon: "GraduationCap",
    permission: "admin.tutors",
    keywords: "tutor fee package packages টিউটর ফি প্যাকেজ",
  },
];
