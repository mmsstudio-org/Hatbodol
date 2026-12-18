// HatBadal — admin settings section cards and nav groups.
// Split out of AdminSettings.tsx; pure data.

import {
  HOME_COPY_FIELDS,
  HOME_COPY_SECTIONS,
  homeCopySettingKey,
} from "@/lib/home-copy";
import { RATE_LIMIT_FIELDS } from "@/lib/rate-limit-shared";
import type { SettingsSection } from "./settings-labels";
import {
  settingsPage,
  type SettingsPageId,
} from "@/lib/settings-pages";

// Every setting key lives in exactly one card. The Donations card
// holds the dynamic payment methods list and the rich-text payment
// instructions. Each card has a one-line description so the admin
// knows what the section controls before touching a field.
export const SECTIONS: SettingsSection[] = [
  {
    id: "identity",
    page: "site-info",
    titleBn: "সাইট পরিচয়",
    titleEn: "Site identity",
    descBn: "সাইটের নাম: ব্রাউজার ট্যাব, ফুটার ও হোমপেজের তথ্যের কার্ডে দেখায়",
    descEn: "Site name, shown in the browser tab, footer and the homepage information card",
    keys: ["site_title_bn", "site_title_en", "show_home_stats"],
  },
  {
    id: "social",
    page: "site-info",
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
    page: "texts" as const,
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
    page: "site-info",
    titleBn: "রং",
    titleEn: "Colours",
    descBn: "সাইটের মূল রং",
    descEn: "The site's main colours",
    keys: ["colour_accent", "colour_bg"],
  },
  {
    id: "logo",
    page: "site-info",
    titleBn: "লোগো / ফেভিকন",
    titleEn: "Logo / Favicon",
    descBn: "লোগো ও ফেভিকন: আপলোড করলে পুরনো ফাইল মুছে যাবে",
    descEn: "Logo and favicon: uploading replaces the old file",
    keys: ["logo_url", "favicon_url"],
  },
  {
    id: "proposals",
    page: "site-info",
    titleBn: "প্রস্তাব",
    titleEn: "Proposals",
    descBn: "প্রস্তাবের ফর্মে সাক্ষাতের স্থানের পরামর্শ, ক্রেতা নিজে লিখেও জায়গা দিতে পারবেন",
    descEn: "Meetup place suggestions in the proposal form; buyers can also type any place",
    keys: ["proposal_meetup_points"],
  },
  {
    // Split from the old Proposals card: these two keys are
    // TECHNICAL, so they live on the Technical page while the
    // BASIC meetup suggestions stay on Site Info. Each permission
    // keeps exactly the fields it could edit before the split.
    id: "sold-rules",
    page: "technical",
    titleBn: "বিক্রির নিয়ম",
    titleEn: "Sold rules",
    descBn: "ক্রেতা কতক্ষণ পর বিক্রি সম্পন্ন করতে পারবেন এবং বিক্রি ফেরত আনার সময়সীমা",
    descEn: "How long a buyer waits before marking a deal sold, and the window to revert a sale",
    keys: ["buyer_sold_delay_hours", "sold_revert_window_days", "listing_edit_requires_review"],
  },
  {
    id: "donations",
    page: "site-info",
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
    // The payment methods list is stored as a TECHNICAL setting,
    // but the Donations card above lives on Site Info. This card
    // renders ONLY for a technical-only grant (no basic access),
    // so that permission keeps editing the methods it could edit
    // before the split. With basic access the methods stay in the
    // Donations card and this card never renders.
    id: "donation-methods",
    page: "technical",
    titleBn: "অনুদানের মাধ্যম",
    titleEn: "Donation payment methods",
    descBn: "অনুদানের মাধ্যম: সাপোর্ট পাতায় যা দেখাবে",
    descEn: "Payment methods, as shown on the support page",
    keys: ["donation_payment_methods"],
  },
  {
    // Fee packages live only in /admin/tutors?tab=packages; this
    // card keeps just the tutor review rule setting.
    id: "tutors",
    page: "technical",
    titleBn: "টিউটর নিয়ম",
    titleEn: "Tutor rules",
    descBn: "যাচাইকৃত টিউটরের গুরুত্বপূর্ণ পরিবর্তনে আবার যাচাইয়ের নিয়ম",
    descEn: "Re-review rule for sensitive changes by a verified tutor",
    keys: ["tutor_sensitive_change_requires_review"],
  },
  {
    id: "payment-verification",
    page: "technical",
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
    page: "technical",
    titleBn: "SMS গেটওয়ে",
    titleEn: "SMS Gateway",
    descBn: "Relay compatible: relay.sabbirmms.com গেটওয়ের জন্য তৈরি",
    descEn: "Relay compatible, built for the relay.sabbirmms.com gateway",
    keys: ["sms_base_url", "sms_send_path", "sms_bulk_path", "sms_bearer_key"],
  },
  {
    id: "telegram",
    page: "technical",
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
    page: "technical",
    titleBn: "SEO ও লিস্টিং",
    titleEn: "SEO & ads",
    descBn: "ads.txt-এর জন্য AdSense Publisher ID। পাবলিক সাইট URL টেলিগ্রাম অংশে আছে, সেটাই sitemap ও robots-এর ঠিকানা ঠিক করে",
    descEn: "AdSense Publisher ID for ads.txt. The public site URL in the Telegram section also sets the sitemap and robots address",
    keys: ["adsense_publisher_id"],
  },
  {
    id: "analytics",
    page: "technical",
    titleBn: "অ্যানালিটিক্স",
    titleEn: "Analytics",
    descBn: "Firebase Analytics-এ ভিজিট, পোস্ট, প্রস্তাব ও বিক্রির হিসাব এবং Performance Monitoring",
    descEn: "Firebase Analytics for visits, posts, proposals and sales, plus Performance Monitoring",
    keys: ["analytics_enabled", "performance_enabled"],
  },
  {
    id: "cleanup",
    page: "technical",
    titleBn: "পরিষ্কার",
    titleEn: "Cleanup",
    descBn: "পুরনো পুশ টোকেন, বিক্রি হওয়া লিস্টিংয়ের ছবি, সেভ না করা আপলোড, ব্যক্তিগত নোটিফিকেশন ও সমাধান হওয়া রিপোর্ট মোছার নিয়ম",
    descEn: "Retention for stale push tokens, sold listing images, unsaved uploads, personal notifications and resolved reports",
    keys: [
      "cleanup_push_token_stale_days",
      "cleanup_sold_image_days",
      "cleanup_orphan_upload_hours",
      "cleanup_notification_read_days",
      "cleanup_report_resolved_days",
      "account_deletion_grace_days",
    ],
  },
  {
    id: "smtp",
    page: "technical",
    titleBn: "SMTP",
    titleEn: "SMTP",
    descBn: "ইমেইল পাঠানোর সার্ভার সেটিংস",
    descEn: "Mail server settings for outgoing email",
    keys: ["email_notifications_enabled", "email_event_new_proposal", "email_event_proposal_accepted", "email_event_tutor_contact", "email_event_tutor_application", "email_event_tutor_match", "email_event_listing_approved", "email_event_listing_rejected", "email_test_max_per_hour", "email_user_max_per_hour", "smtp_host", "smtp_port", "smtp_user", "smtp_password", "smtp_from"],
  },
  {
    id: "storage",
    page: "technical",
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
      "tutor_photo_dimension",
      "tutor_photo_max_size_kb",
      "blog_upload_max_dimension",
      "blog_upload_max_size_kb",
    ],
  },
  {
    id: "phone",
    page: "technical",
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
    page: "technical",
    titleBn: "দুই ধাপের যাচাইকরণ",
    titleEn: "Two-step verification",
    descBn: "দুই ধাপের যাচাইকরণ: ব্যবহারকারীদের জন্য",
    descEn: "Two-step verification for users",
    keys: ["two_factor_for_users", "two_factor_users_required", "totp_window_minutes"],
  },
  {
    id: "profile-rules",
    page: "technical",
    titleBn: "প্রোফাইলের নিয়ম",
    titleEn: "Profile rules",
    descBn: "নাম ও এলাকা কত ঘন ঘন বদলানো যাবে",
    descEn: "How often users can change their name and area",
    keys: ["profile_change_cooldown_days"],
  },
  {
    id: "rate-limits",
    page: "technical",
    titleBn: "রেট লিমিট ও নিরাপত্তা",
    titleEn: "Rate limits & security",
    descBn: "সংবেদনশীল কাজের প্রতি ঘণ্টার সীমা: লগইন যাচাই, প্রস্তাব, পোস্ট, রিপোর্ট, অনুদান যাচাই, পছন্দ ও আপলোড। ০ দিলে সেই সীমা বন্ধ থাকবে",
    descEn: "Hourly limits for sensitive actions: auth checks, proposals, posts, reports, donation verify, favorites and uploads. 0 turns that limit off",
    keys: RATE_LIMIT_FIELDS.filter((f) => f.group === "api").map((f) => f.key),
  },
];

// Logical grouping + display order for the cards and the sticky
// section navigation, per settings page. Site Info: identity,
// contact, then proposals & donations. Texts: homepage copy only.
// Technical: marketplace rules, storage, integrations, security,
// and maintenance last. Remote Config documentation is a
// nav-only entry at the end of Technical, linking to the docs
// card at the bottom of that page.
export const SECTION_GROUPS: {
  id: string;
  page: SettingsPageId;
  titleBn: string;
  titleEn: string;
  sectionIds: string[];
}[] = [
  {
    id: "identity",
    page: "site-info",
    titleBn: "পরিচয় ও রং",
    titleEn: "Identity & colours",
    sectionIds: ["identity", "colours", "logo"],
  },
  {
    id: "contact",
    page: "site-info",
    titleBn: "যোগাযোগ",
    titleEn: "Contact & social",
    sectionIds: ["social"],
  },
  {
    id: "marketplace",
    page: "site-info",
    titleBn: "প্রস্তাব ও অনুদান",
    titleEn: "Proposals & donations",
    sectionIds: ["proposals", "donations"],
  },
  {
    id: "homepage",
    page: "texts" as const,
    titleBn: "হোমপেজের লেখা",
    titleEn: "Homepage copy",
    sectionIds: HOME_COPY_SECTIONS.map((section) => `copy-${section.id}`),
  },
  {
    id: "marketplace-technical",
    page: "technical",
    titleBn: "বিক্রি, টিউটর ও অনুদান",
    titleEn: "Sales, tutors & donations",
    sectionIds: ["sold-rules", "tutors", "donation-methods"],
  },
  {
    id: "storage",
    page: "technical",
    titleBn: "স্টোরেজ ও আপলোড",
    titleEn: "Storage & uploads",
    sectionIds: ["storage"],
  },
  {
    id: "integrations",
    page: "technical",
    titleBn: "ইন্টিগ্রেশন",
    titleEn: "Integrations",
    sectionIds: [
      "telegram",
      "sms-gateway",
      "payment-verification",
      "smtp",
      "analytics",
      "seo",
    ],
  },
  {
    id: "security",
    page: "technical",
    titleBn: "নিরাপত্তা ও সীমা",
    titleEn: "Security & limits",
    sectionIds: ["phone", "twofa", "profile-rules", "rate-limits"],
  },
  {
    id: "maintenance",
    page: "technical",
    titleBn: "রক্ষণাবেক্ষণ ও ডকুমেন্টেশন",
    titleEn: "Maintenance & docs",
    sectionIds: ["cleanup"],
  },
];

export const SECTION_ORDER = SECTION_GROUPS.flatMap((g) => g.sectionIds);

/** Section id -> settings page, for old #settings-<id> anchors and
 *  deep links. Remote Config docs is not a SECTIONS card but its
 *  anchor lives at the bottom of Technical. */
export const SECTION_PAGE: Record<string, SettingsPageId> = {
  ...Object.fromEntries(SECTIONS.map((section) => [section.id, section.page])),
  "remote-config": "technical",
};

/** Where an old /admin/settings#settings-<id> link should land
 *  now. Unknown ids fall back to Site Info with no anchor. A
 *  technical-only caller following the old Proposals/Donations
 *  anchors lands on the Technical card holding the TECHNICAL
 *  fields of that old card. */
export function settingsAnchorHref(
  sectionId: string | null,
  access: { basic: boolean; technical: boolean },
): string {
  if (sectionId && !access.basic && access.technical) {
    if (sectionId === "proposals") {
      return `${settingsPage("technical").href}#settings-sold-rules`;
    }
    if (sectionId === "donations") {
      return `${settingsPage("technical").href}#settings-donation-methods`;
    }
  }
  const page = sectionId ? SECTION_PAGE[sectionId] : undefined;
  if (!page) return settingsPage("site-info").href;
  return `${settingsPage(page).href}#settings-${sectionId}`;
}

export const TEXTAREA_KEYS = new Set([
  "donation_verify_note_bn",
  "donation_verify_note_en",
  ...HOME_COPY_FIELDS.filter((field) => field.textarea).flatMap((field) => {
    const base = homeCopySettingKey(field);
    return [`${base}_bn`, `${base}_en`];
  }),
]);
