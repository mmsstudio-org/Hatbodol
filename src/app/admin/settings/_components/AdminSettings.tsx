// HatBodol — site settings page. Super Admin, or a dynamic role
// granting site_settings.basic / .technical (the API enforces it;
// sections without access simply do not render). Entering the
// page needs no 2FA code; SAVING is a sensitive action and asks
// through the TOTP modal when the 15-minute window has expired,
// then retries the same save. Section cards pack in two masonry
// columns on desktop (natural height, no stretched empty space),
// stacked on mobile, with a sticky section index on top that
// smooth-scrolls to each card. Save is per section. Secrets show
// masked and stay unchanged when left empty. Logo / favicon
// upload replaces the old file. Purge Cache clears the 7-day
// settings cache. Character limits come from the central map in
// src/lib/field-limits.ts and show as a live counter.

"use client";

import { validateTelegramSetting } from "@/lib/telegram-validation";
import { scrollToId } from "@/lib/scroll";
import { toast } from "react-toastify";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { num, useLang, useT2 } from "@/lib/i18n";
import { settingLimit } from "@/lib/field-limits";
import {
  HOME_COPY_FIELDS,
  HOME_COPY_SECTIONS,
  homeCopySettingKey,
} from "@/lib/home-copy";
import { isValidTiptapDoc } from "@/lib/blog";
import { Banner, Btn, Icon, Switch, SkeletonInline, SkeletonSettings } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import RichTextEditor from "@/app/admin/blog/_components/RichTextEditor";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import DonationMethodsEditor from "./DonationMethodsEditor";
import MeetupPointsEditor from "./MeetupPointsEditor";
import PushBroadcastCard from "./PushBroadcastCard";
import CleanupCard from "./CleanupCard";
import StorageProvidersEditor from "./StorageProvidersEditor";
import RemoteConfigInfoCard from "./RemoteConfigInfoCard";
import { RATE_LIMIT_FIELDS } from "@/lib/rate-limit-shared";

interface SettingRow {
  key: string;
  segment: "BASIC" | "TECHNICAL";
  isSecret: boolean;
  value: string | number | boolean | null;
}

interface SettingsSection {
  id: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  keys: string[];
}

// Homepage + footer copy fields are generated from the registry
// in src/lib/home-copy.ts: one BASIC setting pair per sentence,
// labelled with its section position and language.
const HOME_COPY_LABELS: Record<string, [string, string]> = Object.fromEntries(
  HOME_COPY_FIELDS.flatMap((field) => {
    const base = homeCopySettingKey(field);
    return [
      [`${base}_bn`, [`${field.label[0]} (বাংলা)`, `${field.label[1]} (Bangla)`]],
      [`${base}_en`, [`${field.label[0]} (English)`, `${field.label[1]} (English)`]],
    ] as [string, [string, string]][];
  }),
);

const RATE_LIMIT_LABELS: Record<string, [string, string]> =
  Object.fromEntries(
    RATE_LIMIT_FIELDS.map((f) => [f.key, [f.labelBn, f.labelEn]]),
  );
const RATE_LIMIT_HELP: Record<string, [string, string]> = Object.fromEntries(
  RATE_LIMIT_FIELDS.map((f) => [f.key, [f.helpBn, f.helpEn]]),
);
const RATE_LIMIT_UI_RANGES: Record<string, [number, number]> =
  Object.fromEntries(
    RATE_LIMIT_FIELDS.map((f) => [f.key, [f.min, f.max]]),
  );

const LABELS: Record<string, [string, string]> = {
  ...HOME_COPY_LABELS,
  ...RATE_LIMIT_LABELS,
  site_title_bn: ["সাইটের নাম (বাংলা)", "Site title (Bangla)"],
  site_title_en: ["সাইটের নাম (English)", "Site title (English)"],
  tagline_bn: ["ট্যাগলাইন (বাংলা)", "Tagline (Bangla)"],
  tagline_en: ["ট্যাগলাইন (English)", "Tagline (English)"],
  hero_headline_bn: ["হিরো শিরোনাম (বাংলা)", "Hero headline (Bangla)"],
  hero_headline_en: ["হিরো শিরোনাম (English)", "Hero headline (English)"],
  colour_accent: ["অ্যাকসেন্ট রং", "Accent colour"],
  colour_bg: ["পটভূমির রং", "Background colour"],
  logo_url: ["লোগো", "Logo"],
  favicon_url: ["ফেভিকন", "Favicon"],
  contact_email: ["যোগাযোগের ইমেইল", "Contact email"],
  social_facebook_page: ["Facebook Page URL", "Facebook Page URL"],
  social_facebook_group: ["Facebook Group URL", "Facebook Group URL"],
  social_youtube: ["YouTube URL", "YouTube URL"],
  social_linkedin: ["LinkedIn URL", "LinkedIn URL"],
  social_telegram: ["Telegram গ্রুপ / চ্যানেল লিংক", "Telegram group / channel link"],
  social_instagram: ["Instagram URL", "Instagram URL"],
  social_x: ["X (Twitter) URL", "X (Twitter) URL"],
  donation_payment_bn: ["অনুদানের নির্দেশনা (বাংলা)", "Donation payment instructions (Bangla)"],
  donation_payment_en: ["অনুদানের নির্দেশনা (English)", "Donation payment instructions (English)"],
  donation_verify_note_bn: ["ভেরিফাই নোট (বাংলা)", "Verify note (Bangla)"],
  donation_verify_note_en: ["ভেরিফাই নোট (English)", "Verify note (English)"],
  donation_payment_methods: ["পেমেন্ট মাধ্যম", "Payment methods"],
  proposal_meetup_points: ["সাক্ষাতের স্থানের পরামর্শ", "Meetup point suggestions"],
  buyer_sold_delay_hours: ["ক্রেতার বিক্রি সম্পন্নের অপেক্ষা (ঘণ্টা)", "Buyer sold-mark delay (hours)"],
  sold_revert_window_days: ["বিক্রি ফিরিয়ে Active করার সময়সীমা (দিন)", "Sold revert window (days)"],
  profile_change_cooldown_days: ["নাম/এলাকা বদলের অপেক্ষা (দিন)", "Name/area change cooldown (days)"],
  payment_verify_enabled: ["পেমেন্ট ভেরিফিকেশন চালু করুন", "Enable payment verification"],
  payment_verify_base_url: ["Base URL", "Base URL"],
  payment_verify_path: ["Endpoint path", "Endpoint path"],
  payment_verify_bearer_key: ["Bearer key (ঐচ্ছিক)", "Bearer key (optional)"],
  payment_verify_pkg: ["Package / Project name (খালি থাকলে HatBodol)", "Package / Project name (blank = HatBodol)"],
  payment_verify_note: ["ভেরিফিকেশন নোট (ঐচ্ছিক)", "Verification note (optional)"],
  sms_base_url: ["Base URL", "Base URL"],
  sms_send_path: ["Single SMS path", "Single SMS path"],
  sms_bulk_path: ["Bulk SMS path", "Bulk SMS path"],
  sms_bearer_key: ["Bearer key", "Bearer key"],
  site_public_url: ["পাবলিক সাইট URL", "Public site URL"],
  adsense_publisher_id: ["Google AdSense Publisher ID", "Google AdSense Publisher ID"],
  telegram_bot_token: ["টেলিগ্রাম বট টোকেন", "Telegram bot token"],
  telegram_chat_id: ["অ্যাডমিন রিভিউ চ্যাট আইডি (প্রাইভেট)", "Admin review chat ID (private)"],
  telegram_channel_id: ["পাবলিক চ্যানেল আইডি", "Public channel ID"],
  telegram_channel_enabled: ["চ্যানেলে বিজ্ঞাপন পোস্ট করুন", "Post listings to the channel"],
  telegram_webhook_url: ["ওয়েবহুক URL", "Webhook URL"],
  telegram_webhook_secret: ["টেলিগ্রাম ওয়েবহুক সিক্রেট", "Telegram webhook secret"],
  smtp_host: ["SMTP হোস্ট", "SMTP host"],
  smtp_port: ["SMTP পোর্ট", "SMTP port"],
  smtp_user: ["SMTP ব্যবহারকারী", "SMTP user"],
  smtp_password: ["SMTP পাসওয়ার্ড", "SMTP password"],
  smtp_from: ["SMTP প্রেরক", "SMTP from"],
  upload_max_dimension: ["সর্বোচ্চ ডাইমেনশন (পিক্সেল)", "Max dimension (px)"],
  upload_max_size_kb: ["সর্বোচ্চ সাইজ (KB)", "Max size (KB)"],
  upload_max_photos: ["প্রতি বিজ্ঞাপনে ছবি", "Photos per listing"],
  upload_quality: ["WebP কোয়ালিটি (1-100)", "WebP quality (1-100)"],
  upload_drive_enabled: ["Google Drive ছবির অপশন", "Google Drive image option"],
  phone_verification_required: ["ফোন যাচাই বাধ্যতামূলক", "Phone verification required"],
  two_factor_for_users: ["ব্যবহারকারীদের জন্য দুই ধাপের যাচাইকরণ", "Two-step verification for users"],
  two_factor_users_required: ["ব্যবহারকারীদের জন্য বাধ্যতামূলক", "Required for users"],
  analytics_enabled: ["Firebase Analytics চালু করুন", "Enable Firebase Analytics"],
  performance_enabled: ["Firebase Performance চালু করুন", "Enable Firebase Performance"],
  cleanup_push_token_stale_days: ["পুরনো পুশ টোকেন মোছা (দিন)", "Delete stale push tokens after (days)"],
  cleanup_sold_image_days: ["বিক্রির পর ছবি মোছা (দিন)", "Delete sold listing images after (days)"],
  cleanup_orphan_upload_hours: ["সেভ না করা আপলোড মোছা (ঘণ্টা)", "Delete unsaved uploads after (hours)"],
};

// Every setting key lives in exactly one card. The Donations card
// holds the dynamic payment methods list and the rich-text payment
// instructions. Each card has a one-line description so the admin
// knows what the section controls before touching a field.
const SECTIONS: SettingsSection[] = [
  {
    id: "identity",
    titleBn: "সাইট পরিচয়",
    titleEn: "Site identity",
    descBn: "সাইটের নাম: ব্রাউজার ট্যাব, ফুটার ও হোমপেজের তথ্যের কার্ডে দেখায়",
    descEn: "Site name, shown in the browser tab, footer and the homepage information card",
    keys: ["site_title_bn", "site_title_en"],
  },
  {
    id: "social",
    titleBn: "সোশ্যাল ও যোগাযোগ",
    titleEn: "Social & contact",
    descBn: "ফুটারে দেখানো সোশ্যাল লিংক ও যোগাযোগের ইমেইল। খালি রাখলে সেটি দেখাবে না",
    descEn: "Social links and contact email shown in the footer. Empty means hidden",
    keys: [
      "contact_email",
      "social_facebook_page",
      "social_facebook_group",
      "social_youtube",
      "social_linkedin",
      "social_telegram",
      "social_instagram",
      "social_x",
    ],
  },
  // Homepage + footer copy, one card per section. Every public
  // sentence is editable here; a blank field keeps the shipped
  // default text, so a section can never go empty by accident.
  ...HOME_COPY_SECTIONS.map((section) => ({
    id: `copy-${section.id}`,
    titleBn: section.titleBn,
    titleEn: section.titleEn,
    descBn: `${section.descBn}। খালি রাখলে আগের লেখাই দেখাবে।`,
    descEn: `${section.descEn}. Leave a field blank to keep the current text.`,
    keys: HOME_COPY_FIELDS.filter((field) => field.section === section.id)
      // site_title_* already lives in the identity card above.
      .filter((field) => homeCopySettingKey(field) !== "site_title")
      .flatMap((field) => {
        const base = homeCopySettingKey(field);
        return [`${base}_bn`, `${base}_en`];
      }),
  })),
  {
    id: "colours",
    titleBn: "রং",
    titleEn: "Colours",
    descBn: "সাইটের মূল রং",
    descEn: "The site's main colours",
    keys: ["colour_accent", "colour_bg"],
  },
  {
    id: "logo",
    titleBn: "লোগো / ফেভিকন",
    titleEn: "Logo / Favicon",
    descBn: "লোগো ও ফেভিকন: আপলোড করলে পুরনো ফাইল মুছে যাবে",
    descEn: "Logo and favicon: uploading replaces the old file",
    keys: ["logo_url", "favicon_url"],
  },
  {
    id: "proposals",
    titleBn: "প্রস্তাব",
    titleEn: "Proposals",
    descBn: "প্রস্তাবের ফর্মে সাক্ষাতের স্থানের পরামর্শ, ক্রেতা নিজে লিখেও জায়গা দিতে পারবেন",
    descEn: "Meetup place suggestions in the proposal form; buyers can also type any place",
    keys: ["proposal_meetup_points", "buyer_sold_delay_hours", "sold_revert_window_days"],
  },
  {
    id: "donations",
    titleBn: "ডোনেশন",
    titleEn: "Donations",
    descBn: "অনুদানের মাধ্যম ও নির্দেশনা: সাপোর্ট পাতায় যা দেখাবে",
    descEn: "Payment methods and instructions, as shown on the support page",
    keys: [
      "donation_payment_methods",
      "donation_payment_bn",
      "donation_payment_en",
      "donation_verify_note_bn",
      "donation_verify_note_en",
    ],
  },
  {
    id: "payment-verification",
    titleBn: "পেমেন্ট ভেরিফিকেশন",
    titleEn: "Payment Verification",
    descBn: "MMS payment verification: অনুদানের TrxID সার্ভার থেকে যাচাই করা হবে",
    descEn: "MMS payment verification for server-side donation TrxID checks",
    keys: [
      "payment_verify_enabled",
      "payment_verify_base_url",
      "payment_verify_path",
      "payment_verify_bearer_key",
      "payment_verify_pkg",
      "payment_verify_note",
    ],
  },
  {
    id: "sms-gateway",
    titleBn: "SMS গেটওয়ে",
    titleEn: "SMS Gateway",
    descBn: "Relay compatible: relay.sabbirmms.com গেটওয়ের জন্য তৈরি",
    descEn: "Relay compatible, built for the relay.sabbirmms.com gateway",
    keys: ["sms_base_url", "sms_send_path", "sms_bulk_path", "sms_bearer_key"],
  },
  {
    id: "telegram",
    titleBn: "টেলিগ্রাম",
    titleEn: "Telegram",
    descBn: "Telegram বট: অনুমোদনের মেসেজ ও বাটন",
    descEn: "Telegram bot for approval messages and buttons",
    keys: [
      "site_public_url",
      "telegram_bot_token",
      "telegram_chat_id",
      "telegram_channel_id",
      "telegram_channel_enabled",
      "telegram_webhook_url",
      "telegram_webhook_secret",
    ],
  },
  {
    id: "seo",
    titleBn: "SEO ও বিজ্ঞাপন",
    titleEn: "SEO & ads",
    descBn: "ads.txt-এর জন্য AdSense Publisher ID। পাবলিক সাইট URL টেলিগ্রাম অংশে আছে, সেটাই sitemap ও robots-এর ঠিকানা ঠিক করে",
    descEn: "AdSense Publisher ID for ads.txt. The public site URL in the Telegram section also sets the sitemap and robots address",
    keys: ["adsense_publisher_id"],
  },
  {
    id: "push",
    titleBn: "পুশ নোটিফিকেশন",
    titleEn: "Push notifications",
    descBn: "Firebase পুশের অবস্থা ও সবাইকে ব্রডকাস্ট বার্তা",
    descEn: "Firebase push status and broadcast messages to all users",
    keys: [],
  },
  {
    id: "analytics",
    titleBn: "অ্যানালিটিক্স",
    titleEn: "Analytics",
    descBn: "Firebase Analytics-এ ভিজিট, পোস্ট, প্রস্তাব ও বিক্রির হিসাব এবং Performance Monitoring",
    descEn: "Firebase Analytics for visits, posts, proposals and sales, plus Performance Monitoring",
    keys: ["analytics_enabled", "performance_enabled"],
  },
  {
    id: "cleanup",
    titleBn: "পরিষ্কার",
    titleEn: "Cleanup",
    descBn: "পুরনো পুশ টোকেন, বিক্রি হওয়া বিজ্ঞাপনের ছবি ও সেভ না করা আপলোড মোছার নিয়ম",
    descEn: "Retention for stale push tokens, sold listing images and unsaved uploads",
    keys: [
      "cleanup_push_token_stale_days",
      "cleanup_sold_image_days",
      "cleanup_orphan_upload_hours",
    ],
  },
  {
    id: "smtp",
    titleBn: "SMTP",
    titleEn: "SMTP",
    descBn: "ইমেইল পাঠানোর সার্ভার সেটিংস",
    descEn: "Mail server settings for outgoing email",
    keys: ["smtp_host", "smtp_port", "smtp_user", "smtp_password", "smtp_from"],
  },
  {
    id: "storage",
    titleBn: "স্টোরেজ",
    titleEn: "Storage",
    descBn: "ছবি আপলোডের স্টোরেজ প্রোভাইডার ও আপলোড সীমা",
    descEn: "Image storage providers and upload limits",
    keys: [
      "upload_max_dimension",
      "upload_max_size_kb",
      "upload_max_photos",
      "upload_quality",
      "upload_drive_enabled",
    ],
  },
  {
    id: "phone",
    titleBn: "ফোন",
    titleEn: "Phone",
    descBn: "ফোন নম্বর যাচাইয়ের নিয়ম",
    descEn: "Phone number verification rules",
    keys: [
      "phone_verification_required",
      ...RATE_LIMIT_FIELDS.filter((f) => f.group === "otp").map((f) => f.key),
    ],
  },
  {
    id: "twofa",
    titleBn: "দুই ধাপের যাচাইকরণ",
    titleEn: "Two-step verification",
    descBn: "দুই ধাপের যাচাইকরণ: ব্যবহারকারীদের জন্য",
    descEn: "Two-step verification for users",
    keys: ["two_factor_for_users", "two_factor_users_required"],
  },
  {
    id: "profile-rules",
    titleBn: "প্রোফাইলের নিয়ম",
    titleEn: "Profile rules",
    descBn: "নাম ও এলাকা কত ঘন ঘন বদলানো যাবে",
    descEn: "How often users can change their name and area",
    keys: ["profile_change_cooldown_days"],
  },
  {
    id: "rate-limits",
    titleBn: "রেট লিমিট ও নিরাপত্তা",
    titleEn: "Rate limits & security",
    descBn: "সংবেদনশীল কাজের প্রতি ঘণ্টার সীমা: লগইন যাচাই, প্রস্তাব, পোস্ট, রিপোর্ট, অনুদান যাচাই, পছন্দ ও আপলোড। ০ দিলে সেই সীমা বন্ধ থাকবে",
    descEn: "Hourly limits for sensitive actions: auth checks, proposals, posts, reports, donation verify, favorites and uploads. 0 turns that limit off",
    keys: RATE_LIMIT_FIELDS.filter((f) => f.group === "api").map((f) => f.key),
  },
];

// Logical grouping + display order for the cards and the sticky
// section navigation. Identity and content first, then contact,
// homepage copy, marketplace rules, storage, integrations,
// security, and maintenance last. Remote Config documentation is
// a nav-only entry at the end, linking to the docs card at the
// bottom of the page.
const SECTION_GROUPS: {
  id: string;
  titleBn: string;
  titleEn: string;
  sectionIds: string[];
}[] = [
  {
    id: "identity",
    titleBn: "পরিচয় ও রং",
    titleEn: "Identity & colours",
    sectionIds: ["identity", "colours", "logo"],
  },
  {
    id: "contact",
    titleBn: "যোগাযোগ",
    titleEn: "Contact & social",
    sectionIds: ["social"],
  },
  {
    id: "homepage",
    titleBn: "হোমপেজের লেখা",
    titleEn: "Homepage copy",
    sectionIds: HOME_COPY_SECTIONS.map((section) => `copy-${section.id}`),
  },
  {
    id: "marketplace",
    titleBn: "প্রস্তাব ও অনুদান",
    titleEn: "Proposals & donations",
    sectionIds: ["proposals", "donations"],
  },
  {
    id: "storage",
    titleBn: "স্টোরেজ ও আপলোড",
    titleEn: "Storage & uploads",
    sectionIds: ["storage"],
  },
  {
    id: "integrations",
    titleBn: "ইন্টিগ্রেশন",
    titleEn: "Integrations",
    sectionIds: [
      "telegram",
      "sms-gateway",
      "payment-verification",
      "smtp",
      "push",
      "analytics",
      "seo",
    ],
  },
  {
    id: "security",
    titleBn: "নিরাপত্তা ও সীমা",
    titleEn: "Security & limits",
    sectionIds: ["phone", "twofa", "profile-rules", "rate-limits"],
  },
  {
    id: "maintenance",
    titleBn: "রক্ষণাবেক্ষণ ও ডকুমেন্টেশন",
    titleEn: "Maintenance & docs",
    sectionIds: ["cleanup"],
  },
];

const SECTION_ORDER = SECTION_GROUPS.flatMap((g) => g.sectionIds);

const TEXTAREA_KEYS = new Set([
  "donation_verify_note_bn",
  "donation_verify_note_en",
  ...HOME_COPY_FIELDS.filter((field) => field.textarea).flatMap((field) => {
    const base = homeCopySettingKey(field);
    return [`${base}_bn`, `${base}_en`];
  }),
]);

// Short help line under a field, for settings whose meaning is not
// obvious from the label alone.
const HOME_COPY_HELP: Record<string, [string, string]> = Object.fromEntries(
  HOME_COPY_FIELDS.filter((field) => field.textarea).flatMap((field) => {
    const base = homeCopySettingKey(field);
    const help: [string, string] = [
      "হোমপেজ বা ফুটারে এই লেখাটিই দেখাবে। খালি রাখলে আগের লেখাই থাকবে।",
      "This is the exact text shown on the homepage or footer. Leave blank to keep the current text.",
    ];
    return [
      [`${base}_bn`, help],
      [`${base}_en`, help],
    ] as [string, [string, string]][];
  }),
);

const HELP: Record<string, [string, string]> = {
  ...HOME_COPY_HELP,
  ...RATE_LIMIT_HELP,
  profile_change_cooldown_days: [
    "নাম বদলানোর পর আবার নাম বদলাতে এত দিন অপেক্ষা করতে হবে। এলাকার জন্যও আলাদাভাবে একই নিয়ম। প্রথমবার বসানো সবসময় ফ্রি। ০ দিলে অপেক্ষা বন্ধ থাকবে। অ্যাডমিন বদলে দিলে এই নিয়ম প্রযোজ্য নয়।",
    "After changing their display name, a user waits this many days before changing it again. The same rule applies separately to area changes. The first set is always free. 0 turns the cooldown off. Admin edits bypass it.",
  ],
  buyer_sold_delay_hours: [
    "বিক্রেতা প্রস্তাব গ্রহণ করার পর ক্রেতা এত ঘণ্টা পরে বিক্রি সম্পন্ন করতে পারবেন। বিক্রেতার কোনো অপেক্ষা নেই। ০ দিলে অপেক্ষা বন্ধ থাকবে। সর্বোচ্চ ২৪ ঘণ্টা।",
    "After the seller accepts a proposal, the buyer must wait this many hours before marking the deal sold. The seller never waits. 0 turns the delay off. Maximum 24 hours.",
  ],
  sold_revert_window_days: [
    "বিক্রি সম্পন্ন হওয়ার এত দিনের মধ্যে বিক্রেতা বা অ্যাডমিন বিজ্ঞাপন আবার Active করতে পারবেন। Default ৩ দিন, মানে ৭২ ঘণ্টা। এরপর আর ফেরানো যাবে না, কারণ পরে বিক্রি হওয়া বিজ্ঞাপনের ছবি মুছে ফেলা হয়। ০ দিলে সময়সীমা থাকবে না। সর্বোচ্চ ৩০ দিন।",
    "Seller or admin can revert a sold listing to Active within this many days of the sale. Default 3 days, that is 72 hours. After that reverting is closed, because sold listing photos are deleted later. 0 means no time limit. Maximum 30 days.",
  ],
  footer_credit_url_bn: [
    "ফুটারের কৃতিত্বের নামে ক্লিক করলে এই ঠিকানা খুলবে। পুরো https লিংক দিন।",
    "Clicking the credit name in the footer opens this address. Use a full https link.",
  ],
  footer_credit_url_en: [
    "ফুটারের কৃতিত্বের নামে ক্লিক করলে এই ঠিকানা খুলবে। পুরো https লিংক দিন।",
    "Clicking the credit name in the footer opens this address. Use a full https link.",
  ],
  site_public_url: [
    "ডিপ্লয় করা ডোমেইন বা টানেল URL, যেমন https://hatbodol.example.com। Telegram-এর View Product বাটন, ইমেইলের লিংক, sitemap, robots.txt ও llms.txt-এর ঠিকানা এই URL দিয়ে তৈরি হয়। খালি থাকলে NEXTAUTH_URL ব্যবহার হবে। localhost দিলে লিংক শুধু এই মেশিনেই খুলবে, ফোন থেকে খুলবে না।",
    "Deployed domain or tunnel URL, e.g. https://hatbodol.example.com. Telegram View Product buttons, email links, and the sitemap, robots.txt and llms.txt addresses are built from this URL. Empty falls back to NEXTAUTH_URL. A localhost address only opens on this machine, not from a phone.",
  ],
  adsense_publisher_id: [
    "AdSense অ্যাকাউন্টের Publisher ID, pub- দিয়ে শুরু। শুধু সংখ্যা বা ca-pub- দিয়ে শুরু হলেও চলবে, সেভ করার সময় ঠিক করে নেওয়া হবে। এটি সিক্রেট নয়: /ads.txt ফাইলে সবার জন্য প্রকাশিত হয়, যাতে Google যাচাই করতে পারে বিজ্ঞাপন বিক্রির অনুমতি আছে। খালি রাখলে ads.txt-তে কোনো seller লাইন থাকবে না।",
    "The Publisher ID from your AdSense account, starting with pub-. Bare digits or the ca-pub- form also work and are normalised on save. This is not a secret: it is published in /ads.txt so Google can verify the authorized seller. Leave empty and ads.txt carries no seller line.",
  ],
  social_facebook_page: [
    "পুরো https লিংক দিন। খালি রাখলে ফুটারে এই আইকন দেখাবে না।",
    "Full https link. Leave empty and this icon stays hidden in the footer.",
  ],
  social_facebook_group: [
    "পুরো https লিংক দিন। খালি রাখলে ফুটারে এই আইকন দেখাবে না।",
    "Full https link. Leave empty and this icon stays hidden in the footer.",
  ],
  social_youtube: [
    "পুরো https লিংক দিন। খালি রাখলে ফুটারে এই আইকন দেখাবে না।",
    "Full https link. Leave empty and this icon stays hidden in the footer.",
  ],
  social_linkedin: [
    "পুরো https লিংক দিন। খালি রাখলে ফুটারে এই আইকন দেখাবে না।",
    "Full https link. Leave empty and this icon stays hidden in the footer.",
  ],
  social_telegram: [
    "পুরো https লিংক দিন। খালি রাখলে ফুটারে এই আইকন দেখাবে না।",
    "Full https link. Leave empty and this icon stays hidden in the footer.",
  ],
  social_instagram: [
    "পুরো https লিংক দিন। খালি রাখলে ফুটারে এই আইকন দেখাবে না।",
    "Full https link. Leave empty and this icon stays hidden in the footer.",
  ],
  social_x: [
    "পুরো https লিংক দিন। খালি রাখলে ফুটারে এই আইকন দেখাবে না।",
    "Full https link. Leave empty and this icon stays hidden in the footer.",
  ],
  telegram_chat_id: [
    "অ্যাডমিনদের প্রাইভেট রিভিউ চ্যাট বা গ্রুপের আইডি। নতুন পোস্ট অনুমোদনের অপেক্ষায় থাকলে সেটি এখানে আসে Accept ও Deny বাটনসহ, বিক্রেতার নামসহ পুরো তথ্য দিয়ে। এটি পাবলিক নয়, শুধু অ্যাডমিনরা দেখবেন। পাবলিক চ্যানেলের আইডি এখানে দেবেন না।",
    "The private admin review chat or group ID. Pending posts arrive here with Accept and Deny buttons and full info, including the seller name. This is not public, only admins see it. Do not put the public channel ID here.",
  ],
  telegram_channel_id: [
    "সবার জন্য খোলা পাবলিক টেলিগ্রাম চ্যানেলের আইডি। অনুমোদিত বিজ্ঞাপন এখানে পোস্ট হয়, শুধু পাবলিক তথ্য দিয়ে, বিক্রেতার ব্যক্তিগত তথ্য ছাড়া। ঐচ্ছিক: নিচের টগল বন্ধ থাকলে চ্যানেলে কিছুই যাবে না। অ্যাডমিন রিভিউ চ্যাটের আইডি এখানে দেবেন না।",
    "The public Telegram channel ID, open to everyone. Approved listings post here with public info only, never the seller's private details. Optional: with the toggle below off, nothing goes to the channel. Do not put the admin review chat ID here.",
  ],
  telegram_channel_enabled: [
    "চালু থাকলে অনুমোদিত বিজ্ঞাপন উপরের পাবলিক চ্যানেলে পোস্ট হবে। বন্ধ থাকলে শুধু অ্যাডমিন রিভিউ চ্যাটে অনুমোদনের মেসেজ যাবে।",
    "When on, approved listings post to the public channel above. When off, only the admin review chat gets approval messages.",
  ],
  analytics_enabled: [
    "চালু থাকলে পেজ দেখা, পোস্ট, প্রস্তাব, বিক্রি ও অনুদানের মতো ঘটনা Firebase Analytics-এ যাবে। নাম, ইমেইল, ফোন বা TrxID কখনো পাঠানো হয় না। Measurement ID সার্ভারের .env ফাইলে বসাতে হয়।",
    "When on, events such as page views, posts, proposals, sales and donations go to Firebase Analytics. Name, email, phone and TrxID are never sent. The measurement ID belongs in the server .env file.",
  ],
  performance_enabled: [
    "চালু থাকলে Firebase Performance Monitoring পেজ লোড, নেটওয়ার্ক এবং পোস্ট ও প্রস্তাব পাঠানোর সময় মাপবে। বন্ধ করলে কোনো Performance ডেটা যাবে না।",
    "When on, Firebase Performance Monitoring measures page load, network requests, and post and proposal submission time. When off, no Performance data is sent.",
  ],
  cleanup_push_token_stale_days: [
    "এত দিন কোনো ডিভাইস থেকে খবর না এলে সেই পুশ টোকেন মুছে যাবে। ব্যবহারকারী আবার এলে নতুন করে নিবন্ধন হবে।",
    "Push tokens with no activity for this many days are deleted. The device registers again on the next visit.",
  ],
  cleanup_sold_image_days: [
    "বিক্রি সম্পন্ন হওয়ার এত দিন পর বিজ্ঞাপনের আপলোড করা ছবি স্টোরেজ থেকে মুছে যাবে। বিজ্ঞাপনের রেকর্ড ও ইতিহাস থেকে যাবে, ছবির জায়গায় তৈরি কভার দেখাবে। এই দিন বিক্রি ফিরিয়ে Active করার সময়সীমার চেয়ে বেশি রাখুন, নাহলে ফেরানো বিজ্ঞাপনে ছবি নাও থাকতে পারে।",
    "Uploaded images are deleted from storage this many days after a sale completes. The listing record and history stay, with the generated cover shown instead. Keep this longer than the sold revert window, otherwise a reverted listing may reopen with no photos.",
  ],
  cleanup_orphan_upload_hours: [
    "ছবি আপলোড করার পর বিজ্ঞাপন, ব্লগ, গ্যালারি বা লোগোতে সেভ না করলে সেই ছবি এত ঘণ্টা পর স্টোরেজ থেকে মুছে যাবে। সেভ করা ছবি কখনো মোছা হয় না, মোছার আগে আবার যাচাই করা হয় ছবিটি কোথাও ব্যবহার হচ্ছে কিনা। ০ দিলে এই পরিষ্কার বন্ধ থাকবে। ফর্ম অনেকক্ষণ খোলা রেখে পরে সেভ করলে ছবি আবার আপলোড করতে হতে পারে, তাই ২৪ ঘণ্টার কম না রাখাই ভালো।",
    "A photo that was uploaded but never saved into a listing, blog post, gallery item or the logo/favicon is deleted from storage after this many hours. Saved photos are never deleted, and before deleting the system double-checks that the file is not used anywhere. Set 0 to turn this cleanup off. A form left open longer than this may need its photos uploaded again, so keeping at least 24 hours is safer.",
  ],
  upload_max_dimension: [
    "ছবির লম্বা দিকটা (প্রস্থ বা উচ্চতা, যেটা বড়) এই পিক্সেলের বেশি হবে না। ছবি কখনো কাটা হয় না, আসল অনুপাত ঠিক রেখে শুধু ছোট করা হয়।",
    "The longer side (width or height, whichever is bigger) will not exceed this many pixels. Images are never cropped, only shrunk with their original ratio kept.",
  ],
  upload_max_size_kb: [
    "প্রতিটা ছবির ফাইল সাইজ সর্বোচ্চ এত KB হবে। বড় হলে কোয়ালিটি কমিয়ে এই সীমার মধ্যে আনা হবে।",
    "Each image file will be at most this many KB. Quality steps down until it fits.",
  ],
  payment_verify_enabled: [
    "চালু থাকলে সাপোর্ট পাতায় TrxID-এর সাথে টাকার পরিমাণও লাগবে এবং যাচাই সার্ভার থেকে হবে।",
    "When on, the support page also asks for the amount and verification runs server-side.",
  ],
  payment_verify_bearer_key: [
    "সার্ভিসের Bearer key লাগলে দিন, না লাগলে খালি রাখুন। এনক্রিপ্ট করে রাখা হয়।",
    "Add the service bearer key only if it needs one. Stored encrypted.",
  ],
  payment_verify_note: [
    "পেমেন্ট ভেরিফিকেশনের সাথে পাঠানো note লেখাটি বাড়াতে এই লেখা ব্যবহার হয়। দাতা নাম জানালে নাম ও ইমেইলের পরে এটি যোগ হয়। নাম ছাড়া পেমেন্টে এটিই note হিসেবে যায়। অতিরিক্ত কোনো লেখা পাঠাতে না চাইলে খালি রাখুন।",
    "This text extends the note string sent with payment verification. When the donor shares their name, it is appended after the donor name and email. For anonymous payments, it is sent as the note on its own. Leave it empty to send no extra text.",
  ],
  sms_bearer_key: [
    "Relay গেটওয়ের Bearer key। এনক্রিপ্ট করে রাখা হয়, কখনো ব্রাউজারে পাঠানো হয় না।",
    "Bearer key for the Relay gateway. Stored encrypted and never sent to the browser.",
  ],
  upload_drive_enabled: [
    "চালু থাকলে পোস্টের ছবির ধাপে Google Drive লিংকের অপশন দেখাবে। বন্ধ থাকলে শুধু আপলোড করা যাবে, পুরনো Drive ছবি আগের মতোই দেখাবে।",
    "When on, the post photo step offers a Google Drive link. When off, upload only; existing Drive photos keep showing.",
  ],
  sms_bulk_path: [
    "ভবিষ্যতে promotional SMS campaign-এর জন্য bulk endpoint ready রাখা হয়েছে।",
    "Bulk endpoint kept ready for a future promotional SMS campaign.",
  ],
};

const PLACEHOLDERS: Record<string, string> = {
  site_public_url: "https://your-domain.example.com",
  adsense_publisher_id: "pub-XXXXXXXXXXXXXXXX",
  social_facebook_page: "https://www.facebook.com/…",
  social_facebook_group: "https://www.facebook.com/groups/…",
  social_youtube: "https://www.youtube.com/@…",
  social_linkedin: "https://www.linkedin.com/company/…",
  social_telegram: "https://t.me/…",
  social_instagram: "https://www.instagram.com/…",
  social_x: "https://x.com/…",
  payment_verify_base_url: "https://example.com",
  payment_verify_path: "/api/v2/purchase-verify",
  payment_verify_bearer_key: "Bearer key (optional)",
  payment_verify_pkg: "HatBodol",
  payment_verify_note: "Optional extra note text",
  sms_base_url: "https://example.com",
  sms_send_path: "/api/v1/send-sms",
  sms_bulk_path: "/api/v1/send-bulk",
  sms_bearer_key: "Bearer key",
};

// Allowed ranges for number inputs (the API enforces the same).
const NUMBER_RANGES: Record<string, [number, number]> = {
  buyer_sold_delay_hours: [0, 24],
  sold_revert_window_days: [0, 30],
  profile_change_cooldown_days: [0, 90],
  ...RATE_LIMIT_UI_RANGES,
  cleanup_push_token_stale_days: [7, 365],
  cleanup_sold_image_days: [1, 365],
  cleanup_orphan_upload_hours: [0, 720],
  upload_max_dimension: [200, 4000],
  upload_max_size_kb: [20, 5000],
  upload_max_photos: [1, 20],
  upload_quality: [1, 100],
};

/** A stored donation-instruction value as a Tiptap document for
 *  the editor. Stored values are Tiptap JSON; anything else opens
 *  as an empty document. */
function richTextFromStored(value: string): Record<string, unknown> {
  const empty = { type: "doc", content: [{ type: "paragraph" }] };
  if (!value) return empty;
  try {
    const parsed: unknown = JSON.parse(value);
    if (isValidTiptapDoc(parsed)) return parsed;
  } catch {
    // Not JSON: open empty.
  }
  return empty;
}
const COLOR_KEYS = new Set(["colour_accent", "colour_bg"]);

function fieldLabel(key: string, x: (bn: string, en: string) => string) {
  const l = LABELS[key];
  return l ? x(l[0], l[1]) : key;
}

interface TelegramWebhookStatus {
  ok: boolean;
  configured: boolean;
  config_error: string | null;
  description: string | null;
  url: string | null;
  url_is_public: boolean | null;
  pending_update_count: number | null;
  last_error_message: string | null;
  default_url: string | null;
  default_url_is_public: boolean | null;
  last_failure: { message: string; at: string } | null;
  last_success: { message: string; at: string } | null;
  link_base: string | null;
  link_base_is_local: boolean | null;
}

function isLocalOrPrivateUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host === "::1" ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    );
  } catch {
    return false;
  }
}

export default function AdminSettings() {
  const x = useT2();
  const lang = useLang();
  const { status } = useSession();
  const [basic, setBasic] = useState<SettingRow[]>([]);
  const [technical, setTechnical] = useState<SettingRow[]>([]);
  // Which segments the caller may see/save (from the API). A plain
  // Admin has neither and gets the forbidden card.
  const [access, setAccess] = useState({ basic: false, technical: false });
  // Set when a save answers needTwoFactor: the TOTP modal opens,
  // and a correct code retries the exact same action.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [edits, setEdits] = useState<Record<string, string | number | boolean>>({});
  const [saving, setSaving] = useState(false);
  const [purging, setPurging] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [testingPayment, setTestingPayment] = useState(false);
  const [paymentTest, setPaymentTest] = useState<string | null>(null);
  const [smsTestPhone, setSmsTestPhone] = useState("");
  const [testingSms, setTestingSms] = useState(false);
  const [smsTest, setSmsTest] = useState<string | null>(null);
  const [telegramTest, setTelegramTest] = useState<string | null>(null);
  const [webhookStatus, setWebhookStatus] =
    useState<TelegramWebhookStatus | null>(null);
  const [settingWebhook, setSettingWebhook] = useState(false);
  const [webhookSet, setWebhookSet] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  // Per-field eye state for secret inputs (SMTP password, storage
  // secret key, Telegram token…): masked by default, real value on
  // tap. Never persisted anywhere.
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/admin/settings")
      .then((res) => {
        if (res.status === 403) {
          if (!cancelled) setForbidden(true);
          throw new Error("forbidden");
        }
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as {
          basic: SettingRow[];
          technical: SettingRow[];
          access?: { basic: boolean; technical: boolean };
        };
        setBasic(data.basic);
        setTechnical(data.technical);
        if (data.access) setAccess(data.access);
        setEdits({});
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status, refreshKey]);

  // Current Telegram webhook state (getWebhookInfo), loaded when
  // this section renders. Its default_url prefills the webhook URL
  // field while the stored setting is empty.
  const loadWebhookStatus = () => {
    fetch("/api/admin/settings/telegram-webhook-status")
      .then((res) => {
        if (!res.ok) throw new Error("status failed");
        return res.json();
      })
      .then((d) => {
        setWebhookStatus(d as TelegramWebhookStatus);
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    if (status !== "authenticated" || !access.technical) return;
    let cancelled = false;
    fetch("/api/admin/settings/telegram-webhook-status")
      .then((res) => {
        if (!res.ok) throw new Error("status failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        setWebhookStatus(d as TelegramWebhookStatus);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [status, access.technical, refreshKey]);

  /** The webhook URL the "Set webhook" button sends: an unsaved
   *  edit first, then the stored setting, then the server default
   *  (NEXTAUTH_URL + /api/telegram/webhook). */
  const webhookUrlValue = (): string => {
    const edit = edits["TECHNICAL:telegram_webhook_url"];
    if (typeof edit === "string" && edit) return edit;
    const row = [...basic, ...technical].find(
      (r) => r.key === "telegram_webhook_url",
    );
    const stored = typeof row?.value === "string" ? row.value : "";
    if (stored) return stored;
    return webhookStatus?.default_url ?? "";
  };

  const fail = () => toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

  const valueOf = (row: SettingRow): string | number | boolean => {
    const edit = edits[`${row.segment}:${row.key}`];
    if (edit !== undefined) return edit;
    // Secrets come back decrypted from the API (Super Admin only),
    // so a set value shows as dots in its password input, never
    // blank. An unset secret comes back "" and shows the "not set
    // yet" placeholder instead.
    return row.value ?? "";
  };

  // Cross-field time warning: the sold-revert window must stay
  // below the sold-image cleanup days, otherwise a reverted
  // listing may reopen after its photos were deleted. 0 revert
  // days means no limit, which always conflicts.
  const soldTimeConflict = (): boolean => {
    const revertRow = technical.find(
      (r) => r.key === "sold_revert_window_days",
    );
    const cleanupRow = technical.find(
      (r) => r.key === "cleanup_sold_image_days",
    );
    if (!revertRow || !cleanupRow) return false;
    const revertDays = Number(valueOf(revertRow));
    const cleanupDays = Number(valueOf(cleanupRow));
    if (!Number.isFinite(revertDays) || !Number.isFinite(cleanupDays)) {
      return false;
    }
    return revertDays === 0 || revertDays >= cleanupDays;
  };

  const displayOf = (row: SettingRow): string => {
    const v = valueOf(row);
    if (typeof v === "boolean") return v ? "true" : "false";
    return String(v);
  };

  /** Live "১২/৪০" counter for a text field, from the central map.
   *  Number fields, selects, toggles and colour pickers have no
   *  counter; only text inputs and textareas show one. */
  const counter = (key: string, text: string) => {
    const limit = settingLimit(key);
    if (limit === null) return null;
    return (
      <span className="text-[12px] text-muted tabular-nums shrink-0">
        {num(text.length, lang)}/{num(limit, lang)}
      </span>
    );
  };

  /** Field label with its character counter on the same line, so
   *  the counter stays attached to the label it belongs to. */
  const labelWithCounter = (row: SettingRow, text: string) => (
    <span className="flex items-baseline justify-between gap-2">
      <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
      {counter(row.key, text)}
    </span>
  );

  const maxLengthOf = (key: string): number | undefined => {
    const limit = settingLimit(key);
    return limit === null ? undefined : limit;
  };

  const saveSection = (section: SettingsSection) => {
    const rows = [...basic, ...technical].filter((row) =>
      section.keys.includes(row.key),
    );
    const changed = rows.filter((row) => {
      const edit = edits[`${row.segment}:${row.key}`];
      if (edit === undefined) return false;
      if (row.isSecret && (edit === "" || edit === null)) return false;
      return edit !== row.value;
    });
    if (changed.length === 0) {
      toast.info(x("কিছু বদলায়নি।", "Nothing changed."));
      return;
    }
    // Frontend validation for Telegram fields: refuse to save an
    // invalid token / chat id / webhook URL and point at the field.
    const invalid = changed
      .map((row) => ({
        row,
        msg: validateTelegramSetting(row.key, edits[`${row.segment}:${row.key}`]),
      }))
      .find((entry) => entry.msg !== null);
    if (invalid) {
      toast.error(invalid.msg as string);
      const el = document.getElementById(`field-${invalid.row.segment}:${invalid.row.key}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSaving(true);
    const run = async (): Promise<boolean> => {
      for (const row of changed) {
        const edit = edits[`${row.segment}:${row.key}`];
        const res = await fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ segment: row.segment, key: row.key, value: edit }),
        });
        // Window expired: nothing was written yet (the check runs
        // before the write), so ask for a code and retry the save.
        if (await responseNeedsTotp(res)) return false;
        if (!res.ok) throw new Error("save failed");
      }
      return true;
    };
    run()
      .then((done) => {
        if (!done) {
          setTotpRetry(() => () => saveSection(section));
          return;
        }
        toast.success(x("সংরক্ষিত", "Saved"));
        setRefreshKey((k) => k + 1);
      })
      .catch(fail)
      .finally(() => setSaving(false));
  };

  const purge = () => {
    setPurging(true);
    fetch("/api/admin/settings/purge", { method: "POST" })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => purge());
          return;
        }
        if (!res.ok) throw new Error("purge failed");
        toast.success(x("ক্যাশ পরিষ্কার হয়েছে", "Cache purged"));
      })
      .catch(fail)
      .finally(() => setPurging(false));
  };

  const testTelegram = () => {
    setTestingTelegram(true);
    setTelegramTest(null);
    fetch("/api/admin/settings/telegram-test", { method: "POST" })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "test failed");
        setTelegramTest(x("টেস্ট মেসেজ পাঠানো হয়েছে", "Test message sent"));
        toast.success(x("টেস্ট মেসেজ পাঠানো হয়েছে", "Test message sent"));
      })
      .catch((e: unknown) => {
        const msg =
          e instanceof Error ? e.message : x("টেস্ট হয়নি। আবার চেষ্টা করুন।", "Test failed. Try again.");
        setTelegramTest(msg);
        toast.error(msg);
      })
      .finally(() => setTestingTelegram(false));
  };

  const testPayment = () => {
    setTestingPayment(true);
    setPaymentTest(null);
    fetch("/api/admin/settings/payment-verify-test", { method: "POST" })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          reason?: string;
          message?: string | null;
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "test failed");
        const detail = [d?.reason, d?.message].filter(Boolean).join(": ");
        setPaymentTest(
          d?.ok
            ? x("টেস্ট সফল হয়েছে।", "Test succeeded.")
            : x(
                `সার্ভিসে পৌঁছানো গেছে, উত্তর: ${detail}`,
                `Service reached, response: ${detail}`,
              ),
        );
      })
      .catch((e: unknown) => {
        const msg =
          e instanceof Error
            ? e.message
            : x("টেস্ট হয়নি। সেটিংস যাচাই করুন।", "Test failed. Check the settings.");
        setPaymentTest(msg);
        toast.error(msg);
      })
      .finally(() => setTestingPayment(false));
  };

  const testSms = () => {
    setTestingSms(true);
    setSmsTest(null);
    fetch("/api/admin/settings/sms-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: smsTestPhone }),
    })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          reason?: string;
          message?: string | null;
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "test failed");
        if (!d?.ok) {
          throw new Error(
            [d?.reason, d?.message].filter(Boolean).join(": ") ||
              x("টেস্ট SMS পাঠানো যায়নি।", "Test SMS could not be sent."),
          );
        }
        setSmsTest(x("টেস্ট SMS পাঠানো হয়েছে।", "Test SMS sent."));
        toast.success(x("টেস্ট SMS পাঠানো হয়েছে।", "Test SMS sent."));
      })
      .catch((e: unknown) => {
        const msg =
          e instanceof Error
            ? e.message
            : x("টেস্ট হয়নি। সেটিংস যাচাই করুন।", "Test failed. Check the settings.");
        setSmsTest(msg);
        toast.error(msg);
      })
      .finally(() => setTestingSms(false));
  };

  const setWebhook = () => {
    setSettingWebhook(true);
    setWebhookSet(null);
    fetch("/api/admin/settings/telegram-set-webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: webhookUrlValue() }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => setWebhook());
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "set failed");
        setWebhookSet(x("ওয়েবহুক সেট হয়েছে", "Webhook set"));
        toast.success(x("ওয়েবহুক সেট হয়েছে", "Webhook set"));
        loadWebhookStatus();
        setRefreshKey((k) => k + 1);
      })
      .catch((e: unknown) => {
        const msg =
          e instanceof Error ? e.message : x("ওয়েবহুক সেট হয়নি। আবার চেষ্টা করুন।", "Webhook was not set. Try again.");
        setWebhookSet(msg);
        toast.error(msg);
      })
      .finally(() => setSettingWebhook(false));
  };

  const uploadAsset = (row: SettingRow, file: File) => {
    setUploadingKey(row.key);
    const form = new FormData();
    form.append("file", file);
    form.append("key", row.key);
    fetch("/api/admin/settings/asset", { method: "POST", body: form })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => uploadAsset(row, file));
          return;
        }
        const d = (await res.json()) as { url?: string; error?: string };
        if (!res.ok) throw new Error(d.error ?? "upload failed");
        setEdits((prev) => ({ ...prev, [`${row.segment}:${row.key}`]: d.url ?? "" }));
        toast.success(x("আপলোড হয়েছে", "Uploaded"));
      })
      .catch(() =>
        toast.error(x("আপলোড হয়নি। স্টোরেজ সেটিংস দেখুন।", "Upload failed. Check storage settings.")),
      )
      .finally(() => setUploadingKey(null));
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    scrollToId(`settings-${id}`);
  };

  // Scrollspy for the sticky section pills: the section nearest the
  // top of the viewport (under the sticky header + pill bar) is the
  // active pill. Re-observes when the visible sections change.
  useEffect(() => {
    if (loading) return;
    const els = Array.from(
      document.querySelectorAll<HTMLElement>('[id^="settings-"]'),
    );
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id.replace("settings-", ""));
          }
        }
      },
      { rootMargin: "-180px 0px -65% 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [loading, basic, technical]);

  const renderField = (row: SettingRow) => {
    const id = `${row.segment}:${row.key}`;
    const v = valueOf(row);
    if (row.key === "donation_payment_methods") {
      return (
        <div key={row.key}>
          <DonationMethodsEditor
            value={String(v)}
            onChange={(json) =>
              setEdits((prev) => ({ ...prev, [id]: json }))
            }
          />
        </div>
      );
    }
    if (row.key === "proposal_meetup_points") {
      return (
        <div key={row.key}>
          <MeetupPointsEditor
            value={String(v)}
            onChange={(json) =>
              setEdits((prev) => ({ ...prev, [id]: json }))
            }
          />
        </div>
      );
    }
    if (row.key === "donation_payment_bn" || row.key === "donation_payment_en") {
      return (
        <div key={row.key} className="grid gap-1">
          <span className="text-[13px] font-medium">
            {fieldLabel(row.key, x)}
          </span>
          <RichTextEditor
            initialContent={richTextFromStored(String(v))}
            onChange={(doc) =>
              setEdits((prev) => ({ ...prev, [id]: JSON.stringify(doc) }))
            }
          />
          <span className="text-[12px] text-muted">
            {x(
              "সাপোর্ট পাতায় এই লেখাটিই দেখাবে।",
              "This text is what the support page shows.",
            )}
          </span>
        </div>
      );
    }
    // Webhook URL: while the stored setting is empty, prefill with
    // the server default (NEXTAUTH_URL + /api/telegram/webhook) so
    // the admin can press "Set webhook" without typing anything.
    // The prefill is display-only: nothing is saved until the admin
    // edits the field or presses "Set webhook".
    if (row.key === "telegram_webhook_url") {
      const shown = webhookUrlValue();
      return (
        <label key={row.key} id={`field-${row.segment}:${row.key}`} className="grid gap-1">
          {labelWithCounter(row, shown)}
          <input
            value={shown}
            maxLength={maxLengthOf(row.key)}
            onChange={(e) =>
              setEdits((prev) => ({ ...prev, [id]: e.target.value }))
            }
            placeholder="https://…/api/telegram/webhook"
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          {shown && isLocalOrPrivateUrl(shown) && (
            <span className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
              {x(
                "সতর্কতা: এটি localhost/private URL। Telegram সার্ভার এখানে পৌঁছাতে পারবে না, তাই Approve/Decline বাটন কাজ করবে না। Public https tunnel বা deployed domain দিয়ে তারপর Set webhook চাপুন।",
                "Warning: this is a localhost/private URL. Telegram servers cannot reach it, so Approve/Decline buttons will not work. Use a public HTTPS tunnel or deployed domain, then press Set webhook.",
              )}

          {(() => {
            const msg = validateTelegramSetting("telegram_webhook_url", shown);
            return msg ? (
              <span className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[12px] leading-relaxed text-bad">
                {msg}
              </span>
            ) : null;
          })()}
            </span>
          )}
        </label>
      );
    }
    if (typeof row.value === "boolean" || row.key === "phone_verification_required" || row.key === "telegram_channel_enabled") {
      return (
        <div key={row.key} className="flex items-center justify-between gap-3 py-1">
          <span className="text-[14px] font-medium">{fieldLabel(row.key, x)}</span>
          <Switch
            on={v === true || v === "true"}
            onChange={(val) => setEdits((prev) => ({ ...prev, [id]: val }))}
          />
        </div>
      );
    }
    if (COLOR_KEYS.has(row.key)) {
      return (
        <label key={row.key} id={`field-${row.segment}:${row.key}`} className="grid gap-1">
          <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
          <span className="flex gap-2 items-center">
            <input
              type="color"
              value={typeof v === "string" && v.startsWith("#") ? v : "#1F5A44"}
              onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
              className="w-11 h-11 rounded-lg border border-line bg-surface cursor-pointer"
            />
            <input
              value={String(v)}
              maxLength={maxLengthOf(row.key)}
              onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
              className="flex-1 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </span>
        </label>
      );
    }
    if (TEXTAREA_KEYS.has(row.key)) {
      return (
        <label key={row.key} id={`field-${row.segment}:${row.key}`} className="grid gap-1">
          {labelWithCounter(row, String(v))}
          <textarea
            value={String(v)}
            maxLength={maxLengthOf(row.key)}
            onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
            rows={3}
            className="w-full px-3 py-2 rounded-lg bg-surface border border-line outline-none text-[14px] focus:border-accent"
          />
          {HELP[row.key] && (
            <span className="text-[12px] text-muted">
              {x(HELP[row.key][0], HELP[row.key][1])}
            </span>
          )}
        </label>
      );
    }
    if (row.key === "logo_url" || row.key === "favicon_url") {
      return (
        <div key={row.key} className="grid gap-1">
          {labelWithCounter(row, String(v))}
          <span className="flex gap-2 items-center flex-wrap">
            <input
              value={String(v)}
              maxLength={maxLengthOf(row.key)}
              onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
              placeholder="https://…"
              className="flex-1 min-w-40 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
            <label className="h-11 px-3 rounded-lg bg-surface2 border border-line grid place-items-center text-[14px] cursor-pointer">
              {uploadingKey === row.key
                ? x("আপলোড হচ্ছে…", "Uploading…")
                : x("ছবি আপলোড", "Upload image")}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadAsset(row, f);
                  e.target.value = "";
                }}
              />
            </label>
          </span>
          {typeof v === "string" && v && (
            <span className="text-[12px] text-muted break-all">{v}</span>
          )}
        </div>
      );
    }
    // Secret fields (SMTP password, storage secret key, Telegram
    // token…): password-type input so a set value renders as dots,
    // never blank, with an eye button to reveal the real value.
    // An unset secret shows an empty input with a "not set yet"
    // placeholder. Only changed values are sent on save.
    const secret = row.isSecret;
    const shown = showSecrets[row.key] ?? false;
    const secretValue = displayOf(row);
    return (
      <label key={row.key} id={`field-${row.segment}:${row.key}`} className="grid gap-1">
        {typeof row.value === "number" ? (
          <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
        ) : (
          labelWithCounter(row, secretValue)
        )}
        <span className="flex gap-2 items-center">
          <input
            value={secretValue}
            type={
              secret
                ? shown
                  ? "text"
                  : "password"
                : typeof row.value === "number"
                  ? "number"
                  : "text"
            }
            maxLength={typeof row.value === "number" ? undefined : maxLengthOf(row.key)}
            min={NUMBER_RANGES[row.key]?.[0]}
            max={NUMBER_RANGES[row.key]?.[1]}
            autoComplete="off"
            placeholder={
              secret && !secretValue
                ? PLACEHOLDERS[row.key] ??
                  x("এখনো সেট করা হয়নি", "Not set yet")
                : PLACEHOLDERS[row.key]
            }
            onChange={(e) => {
              const raw = e.target.value;
              const parsed =
                typeof row.value === "number"
                  ? raw === ""
                    ? 0
                    : Number(raw)
                  : raw;
              setEdits((prev) => ({ ...prev, [id]: parsed }));
            }}
            className="flex-1 min-w-0 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          {secret && (
            <button
              type="button"
              aria-label={
                shown ? x("লুকান", "Hide value") : x("দেখুন", "Show value")
              }
              onClick={() =>
                setShowSecrets((prev) => ({ ...prev, [row.key]: !shown }))
              }
              className="w-11 h-11 shrink-0 grid place-items-center rounded-lg border border-line bg-surface hover:bg-surface2 cursor-pointer"
            >
              <Icon n={shown ? "EyeOff" : "Eye"} s={18} />
            </button>
          )}
        </span>
        {HELP[row.key] && (
          <span className="text-[12px] text-muted">
            {x(HELP[row.key][0], HELP[row.key][1])}
          </span>
        )}
        {(() => {
          const msg = validateTelegramSetting(row.key, secretValue);
          return msg ? (
            <span className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[12px] leading-relaxed text-bad">
              {msg}
            </span>
          ) : null;
        })()}
        {(row.key === "sold_revert_window_days" ||
          row.key === "cleanup_sold_image_days") &&
          soldTimeConflict() && (
            <span className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
              {x(
                "সতর্কতা: বিক্রি ফিরিয়ে Active করার সময়সীমা ছবি মোছার দিনের চেয়ে কম রাখুন। সমান বা বেশি হলে, বা ০ দিয়ে সময়সীমা বন্ধ রাখলে, ফেরানো বিজ্ঞাপনে ছবি নাও থাকতে পারে, কারণ ছবি আগেই মুছে যেতে পারে।",
                "Warning: keep the sold revert window below the sold image cleanup days. If it is equal or longer, or 0 for no limit, a reverted listing may have no photos because they were already deleted.",
              )}
            </span>
          )}
      </label>
    );
  };

  if (status === "loading" || (loading && !forbidden)) {
    return <SkeletonSettings label={x("সাইট সেটিংস লোড হচ্ছে", "Loading site settings")} />;
  }
  if (forbidden) {
    return (
      <Card className="text-center py-12 grid gap-2 justify-items-center">
        <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
          <Icon n="Lock" s={24} />
        </span>
        <div className="font-serif font-bold text-[17px]">
          {x("প্রবেশাধিকার নেই", "No access")}
        </div>
        <p className="text-[14px] text-muted">
          {x(
            "সাইট সেটিংস শুধু Super Admin, অথবা অনুমতি পাওয়া রোল বদলাতে পারে।",
            "Site Settings is for the Super Admin, or a role granted access.",
          )}
        </p>
      </Card>
    );
  }

  const allRows = [...basic, ...technical];
  const rowsByKey = new Map(allRows.map((row) => [row.key, row]));
  // Only sections the caller has access to (their rows came back
  // from the API). A basic-only grant hides every technical card.
  const visibleSections = SECTIONS.filter(
    (section) =>
      section.keys.some((key) => rowsByKey.has(key)) ||
      (section.id === "push" && access.technical),
  ).sort(
    (a, b) => SECTION_ORDER.indexOf(a.id) - SECTION_ORDER.indexOf(b.id),
  );
  const visibleById = new Map(visibleSections.map((s) => [s.id, s]));

  return (
    <div>
      <AdminTitle
        title={x("সাইট সেটিংস", "Site Settings")}
        sub={x("সাইটের সব লেখা, রং ও টেকনিক্যাল সেটিংস", "All site copy, colours and technical settings")}
        actions={
          <Btn
            v="secondary"
            size="sm"
            icon="RotateCcw"
            st={purging ? "disabled" : "default"}
            onClick={purge}
          >
            {purging ? x("পরিষ্কার হচ্ছে…", "Purging…") : x("ক্যাশ পরিষ্কার করুন", "Purge cache")}
          </Btn>
        }
      />

      {/* Sticky grouped section index: chips smooth-scroll to each
          card, scroll-spy highlights the current one. Remote Config
          documentation is marked as docs and links to the bottom
          card. */}
      <nav
        aria-label={x("সেটিংস অংশ", "Settings sections")}
        className="sticky top-14 lg:top-16 z-20 mb-3 rounded-lg bg-surface border border-line px-2 py-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1"
      >
        {SECTION_GROUPS.map((group) => {
          const sections = group.sectionIds
            .map((id) => visibleById.get(id))
            .filter((section) => section !== undefined);
          const showRemoteConfig =
            group.id === "maintenance" && access.technical;
          if (sections.length === 0 && !showRemoteConfig) return null;
          return (
            <span key={group.id} className="contents">
              <span className="text-[10px] font-bold uppercase tracking-wide text-muted pl-1">
                {x(group.titleBn, group.titleEn)}
              </span>
              {sections.map((section) => {
                const active = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => scrollToSection(section.id)}
                    className={`min-h-7 px-2 py-0.5 rounded-full border text-[12px] leading-tight cursor-pointer ${
                      active
                        ? "border-accent bg-accent text-accent-c font-semibold"
                        : "border-line bg-surface2 font-medium hover:border-accent"
                    }`}
                  >
                    {x(section.titleBn, section.titleEn)}
                  </button>
                );
              })}
              {showRemoteConfig && (
                <button
                  type="button"
                  aria-current={
                    activeSection === "remote-config" ? "true" : undefined
                  }
                  onClick={() => scrollToSection("remote-config")}
                  className={`min-h-7 px-2 py-0.5 rounded-full border text-[12px] leading-tight cursor-pointer inline-flex items-center gap-1 ${
                    activeSection === "remote-config"
                      ? "border-accent bg-accent text-accent-c font-semibold"
                      : "border-dashed border-accent bg-surface2 font-medium hover:border-accent"
                  }`}
                >
                  <Icon n="BookOpen" s={12} />
                  {x("Remote Config", "Remote Config")}
                  <span className="text-[9px] font-bold uppercase tracking-wide rounded-full border border-current px-1">
                    Docs
                  </span>
                </button>
              )}
            </span>
          );
        })}
      </nav>

      <Banner t="info" icon="Info">
        {x(
          "গোপন তথ্য (টোকেন, কী, পাসওয়ার্ড) এনক্রিপ্ট করে সংরক্ষণ করা হয়। খালি রাখলে আগের মানটাই থাকবে।",
          "Secrets (tokens, keys, passwords) are stored encrypted. Leave empty to keep the stored value.",
        )}
      </Banner>

      {/* Masonry columns: each card keeps its natural height and
          packs tightly, so a short card never stretches to match a
          long neighbour. Stacked single column on mobile. */}
      <div className="columns-1 md:columns-2 gap-5 mt-4">
        {visibleSections.map((section) => (
          <div
            key={section.id}
            id={`settings-${section.id}`}
            className="scroll-mt-52 lg:scroll-mt-44 break-inside-avoid mb-5"
          >
            <Card className="grid gap-3 content-start">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <span className="grid gap-0.5">
                  <b>{x(section.titleBn, section.titleEn)}</b>
                  <span className="text-[12.5px] text-muted">
                    {x(section.descBn, section.descEn)}
                  </span>
                </span>
                {section.keys.length > 0 && (
                  <Btn size="sm" st={saving ? "disabled" : "default"} onClick={() => saveSection(section)}>
                    {x("সংরক্ষণ", "Save")}
                  </Btn>
                )}
              </div>
              {section.id === "payment-verification" && (
                <div className="grid gap-2">
                  <p className="rounded-lg bg-surface2 border border-line px-3 py-2 text-[12.5px] text-muted leading-relaxed">
                    {x(
                      "MMS payment verification-এর জন্য এই সেটিংস। Base URL, endpoint path ও ঐচ্ছিক Bearer key Super Admin নিজে বসাবেন। যাচাই সবসময় সার্ভার থেকে হবে, ব্রাউজার থেকে নয়।",
                      "Settings for MMS payment verification. The Super Admin sets the base URL, endpoint path and optional bearer key. Verification always runs server-side, never from the browser.",
                    )}
                  </p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="BadgeCheck"
                      st={testingPayment ? "disabled" : "default"}
                      onClick={testPayment}
                    >
                      {testingPayment
                        ? x("টেস্ট হচ্ছে…", "Testing…")
                        : x("সংযোগ টেস্ট করুন", "Test connection")}
                    </Btn>
                    {paymentTest && (
                      <span className="text-[13px] text-muted break-words">{paymentTest}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-muted">
                    {x(
                      "আগে সেটিংস সেভ করুন, তারপর টেস্ট করুন। টেস্টে একটি dummy TrxID পাঠানো হবে।",
                      "Save the settings first, then test. The test sends a dummy TrxID.",
                    )}
                  </p>
                </div>
              )}
              {section.id === "sms-gateway" && (
                <div className="grid gap-2">
                  <p className="rounded-lg bg-surface2 border border-line px-3 py-2 text-[12.5px] text-muted leading-relaxed">
                    {x(
                      "Relay compatible: এই SMS সেটিংস relay.sabbirmms.com গেটওয়ের জন্য তৈরি, অন্য কোনো গেটওয়ের সাথে গুলিয়ে ফেলবেন না। Base URL, path ও Bearer key Super Admin নিজে বসাবেন। SMS সবসময় সার্ভার থেকে যাবে।",
                      "Relay compatible: these SMS settings are built for the relay.sabbirmms.com gateway, not another gateway. The Super Admin sets the base URL, paths and bearer key. SMS is always sent server-side.",
                    )}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      value={smsTestPhone}
                      onChange={(e) => setSmsTestPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      inputMode="tel"
                      autoComplete="off"
                      className="flex-1 min-w-40 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
                    />
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Send"
                      st={testingSms ? "disabled" : "default"}
                      onClick={testSms}
                    >
                      {testingSms
                        ? x("পাঠানো হচ্ছে…", "Sending…")
                        : x("টেস্ট SMS পাঠান", "Send test SMS")}
                    </Btn>
                  </div>
                  {smsTest && (
                    <span className="text-[13px] text-muted break-words">{smsTest}</span>
                  )}
                  <p className="text-[12px] text-muted">
                    {x(
                      "আগে সেটিংস সেভ করুন, তারপর নিজের নম্বরে টেস্ট SMS পাঠান।",
                      "Save the settings first, then send a test SMS to your own number.",
                    )}
                  </p>
                </div>
              )}
              {section.id === "push" && (
                <PushBroadcastCard
                  onNeedTwoFactor={(retry) => setTotpRetry(() => retry)}
                />
              )}
              {section.id === "cleanup" && (
                <CleanupCard
                  onNeedTwoFactor={(retry) => setTotpRetry(() => retry)}
                />
              )}
              {section.id === "storage" && (
                <StorageProvidersEditor
                  onNeedTwoFactor={(retry) => setTotpRetry(() => retry)}
                />
              )}
              {section.id === "telegram" && (
                <div className="grid gap-1.5">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Send"
                      st={testingTelegram ? "disabled" : "default"}
                      onClick={testTelegram}
                    >
                      {testingTelegram
                        ? x("পাঠানো হচ্ছে…", "Sending…")
                        : x("টেস্ট মেসেজ পাঠান", "Send test message")}
                    </Btn>
                    {telegramTest && (
                      <span className="text-[13px] text-muted break-words">{telegramTest}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-muted">
                    {x(
                      "অনুমোদন / প্রত্যাখ্যান বাটনসহ একটি টেস্ট মেসেজ যাবে। বাটন চাপলে কোনো বিজ্ঞাপন বদলাবে না।",
                      "Sends a test message with Approve / Decline buttons. Tapping them changes no listing.",
                    )}
                  </p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Link2"
                      st={settingWebhook ? "disabled" : "default"}
                      onClick={setWebhook}
                    >
                      {settingWebhook
                        ? x("সেট হচ্ছে…", "Setting…")
                        : x("ওয়েবহুক সেট করুন", "Set webhook")}
                    </Btn>
                    {webhookSet && (
                      <span className="text-[13px] text-muted break-words">{webhookSet}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-muted break-words">
                    {webhookStatus === null
                      ? <SkeletonInline className="h-4 w-56" />
                      : webhookStatus.config_error
                        ? webhookStatus.config_error
                        : !webhookStatus.ok
                          ? x(
                              `Telegram অবস্থা পড়া যায়নি: ${webhookStatus.description ?? "unknown error"}`,
                              `Could not read Telegram status: ${webhookStatus.description ?? "unknown error"}`,
                            )
                          : webhookStatus.url
                            ? x(
                                `ওয়েবহুক চালু আছে: ${webhookStatus.url}`,
                                `Webhook is set: ${webhookStatus.url}`,
                              )
                            : x(
                                "ওয়েবহুক এখনো সেট করা হয়নি। Public https URL দিয়ে Set webhook চাপুন।",
                                "Webhook is not set yet. Enter a public HTTPS URL and press Set webhook.",
                              )}
                  </p>
                  {webhookStatus?.link_base && (
                    <p className="text-[12px] text-muted break-words">
                      {x(
                        `View Product লিংকের ঠিকানা: ${webhookStatus.link_base}`,
                        `View Product link base: ${webhookStatus.link_base}`,
                      )}
                    </p>
                  )}
                  {webhookStatus?.link_base_is_local && (
                    <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
                      {x(
                        "সতর্কতা: লিংকের ঠিকানা localhost বা প্রাইভেট। View Product বাটন ফোন থেকে নাও খুলতে পারে, আর Telegram বাটনটি বাতিল করলে মেসেজ বাটন ছাড়াই আবার পাঠানো হবে। উপরে পাবলিক সাইট URL-এ ডিপ্লয় করা ডোমেইন বা টানেল URL বসান।",
                        "Warning: the link base is localhost or private. View Product buttons may not open from a phone, and if Telegram rejects the button the message is resent without it. Set a deployed domain or tunnel URL as the Public site URL above.",
                      )}
                    </p>
                  )}
                  {webhookStatus?.url && webhookStatus.url_is_public === false && (
                    <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
                      {x(
                        "সতর্কতা: Telegram-এ সেট করা webhook URL public নয়। Telegram localhost/private address-এ callback পাঠাতে পারে না। Tunnel বা deployed domain ব্যবহার করে আবার Set webhook চাপুন।",
                        "Warning: the webhook URL registered with Telegram is not public. Telegram cannot send callbacks to localhost/private addresses. Use a tunnel or deployed domain and press Set webhook again.",
                      )}
                    </p>
                  )}
                  {webhookStatus !== null &&
                    webhookStatus.pending_update_count !== null &&
                    webhookStatus.pending_update_count > 0 && (
                      <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
                        {x(
                          `অপেক্ষমাণ আপডেট: ${num(webhookStatus.pending_update_count, lang)}টি। এর মানে Telegram callback পৌঁছাতে ব্যর্থ হচ্ছে। Public webhook URL ঠিক করে আবার Set webhook চাপুন।`,
                          `Pending updates: ${webhookStatus.pending_update_count}. Telegram callback delivery is failing. Fix the public webhook URL and press Set webhook again.`,
                        )}
                      </p>
                    )}
                  {webhookStatus?.last_error_message && (
                    <p className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[12px] leading-relaxed text-bad break-words">
                      {x(
                        `Telegram শেষ ত্রুটি: ${webhookStatus.last_error_message}`,
                        `Telegram last error: ${webhookStatus.last_error_message}`,
                      )}
                    </p>
                  )}
                  {webhookStatus?.last_failure && (
                    <p className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[12px] leading-relaxed text-bad break-words">
                      {x(
                        `সাইটে রেকর্ড করা শেষ Telegram ব্যর্থতা: ${webhookStatus.last_failure.message}`,
                        `Last Telegram failure recorded by the site: ${webhookStatus.last_failure.message}`,
                      )}
                    </p>
                  )}
                  {webhookStatus?.last_success && (
                    <p className="text-[12px] text-muted break-words">
                      {x(
                        `শেষ সফল Telegram কাজ: ${webhookStatus.last_success.message}`,
                        `Last successful Telegram action: ${webhookStatus.last_success.message}`,
                      )}
                    </p>
                  )}
                  <p className="text-[12px] text-muted">
                    {x(
                      "টোকেন, চ্যাট আইডি বা webhook secret বদলালে আগে Save করুন। Secret বদলানোর পর অবশ্যই আবার Set webhook চাপুন, না হলে callback secret mismatch হবে। Test আর Set webhook সবসময় saved settings ব্যবহার করে।",
                      "After changing the token, chat ID or webhook secret, Save first. After changing the secret you must press Set webhook again or callbacks will fail with a secret mismatch. Test and Set webhook always use saved settings.",
                    )}
                  </p>
                </div>
              )}
              {section.keys.map((key) => {
                const row = rowsByKey.get(key);
                return row ? renderField(row) : null;
              })}
            </Card>
          </div>
        ))}
      </div>

      {access.technical && <RemoteConfigInfoCard />}

      {totpRetry && (
        <TotpConfirmModal
          title={x(
            "সেভ করার আগে যাচাই করুন",
            "Verify before saving",
          )}
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}
    </div>
  );
}
