// HatBadal — admin settings field labels, help text, placeholders
// and number ranges. Split out of AdminSettings.tsx; pure data.

import { HOME_COPY_FIELDS, homeCopySettingKey } from "@/lib/home-copy";
import type { SettingsPageId } from "@/lib/settings-pages";
import { RATE_LIMIT_FIELDS } from "@/lib/rate-limit-shared";

export interface SettingRow {
  key: string;
  segment: "BASIC" | "TECHNICAL";
  isSecret: boolean;
  value: string | number | boolean | null;
}

export interface SettingsSection {
  id: string;
  /** Which of the three settings pages this card lives on. */
  page: SettingsPageId;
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

export const LABELS: Record<string, [string, string]> = {
  ...HOME_COPY_LABELS,
  ...RATE_LIMIT_LABELS,
  site_title_bn: ["সাইটের নাম (বাংলা)", "Site title (Bangla)"],
  site_title_en: ["সাইটের নাম (English)", "Site title (English)"],
  show_home_stats: ["হোমপেজে পরিসংখ্যান দেখান", "Show homepage stats"],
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
  payment_verify_pkg: ["Package / Project name (খালি থাকলে HatBadal)", "Package / Project name (blank = HatBadal)"],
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
  telegram_channel_enabled: ["চ্যানেলে লিস্টিং পোস্ট করুন", "Post listings to the channel"],
  telegram_webhook_url: ["ওয়েবহুক URL", "Webhook URL"],
  telegram_webhook_secret: ["টেলিগ্রাম ওয়েবহুক সিক্রেট", "Telegram webhook secret"],
  email_notifications_enabled: ["ইমেইল নোটিফিকেশন চালু করুন", "Enable email notifications"],
  email_event_new_proposal: ["নতুন প্রস্তাবের ইমেইল", "New proposal email"],
  email_event_proposal_accepted: ["প্রস্তাব গ্রহণের ইমেইল", "Proposal accepted email"],
  email_event_tutor_contact: ["টিউটর যোগাযোগের ইমেইল", "Tutor contact request email"],
  email_event_tutor_application: ["টিউটর আবেদনের ইমেইল", "Tutor application email"],
  email_event_tutor_match: ["টিউটর মিলের ইমেইল", "Tutor match email"],
  email_event_listing_approved: ["লিস্টিং অনুমোদনের ইমেইল", "Listing approved email"],
  email_event_listing_rejected: ["লিস্টিং প্রত্যাখ্যানের ইমেইল", "Listing rejected email"],
  email_test_max_per_hour: ["টেস্ট ইমেইল সীমা (প্রতি ঘণ্টায়, প্রতি অ্যাডমিন)", "Test email limit (per hour, per admin)"],
  email_user_max_per_hour: ["ব্যবহারকারীর ইমেইল সীমা (প্রতি ঘণ্টায়, প্রতি ব্যবহারকারী)", "User email limit (per hour, per user)"],
  smtp_host: ["SMTP হোস্ট", "SMTP host"],
  smtp_port: ["SMTP পোর্ট", "SMTP port"],
  smtp_user: ["SMTP ব্যবহারকারী", "SMTP user"],
  smtp_password: ["SMTP পাসওয়ার্ড", "SMTP password"],
  smtp_from: ["SMTP প্রেরক", "SMTP from"],
  upload_max_dimension: ["সর্বোচ্চ ডাইমেনশন (পিক্সেল)", "Max dimension (px)"],
  upload_max_size_kb: ["সর্বোচ্চ সাইজ (KB)", "Max size (KB)"],
  upload_max_photos: ["প্রতি লিস্টিংয়ে ছবি", "Photos per listing"],
  upload_quality: ["WebP কোয়ালিটি (1-100)", "WebP quality (1-100)"],
  upload_drive_enabled: ["Google Drive ছবির অপশন", "Google Drive image option"],
  tutor_photo_dimension: ["টিউটর ছবির মাপ (বর্গ, পিক্সেল)", "Tutor photo size (square, px)"],
  tutor_photo_max_size_kb: ["টিউটর ছবির সর্বোচ্চ সাইজ (KB)", "Tutor photo max size (KB)"],
  blog_upload_max_dimension: ["Blog ছবির সর্বোচ্চ pixel", "Blog image max pixel"],
  blog_upload_max_size_kb: ["Blog ছবির সর্বোচ্চ size (KB)", "Blog image max size (KB)"],
  listing_edit_requires_review: ["লিস্টিং সম্পাদনায় আবার পর্যালোচনা", "Listing edit requires review"],
  tutor_sensitive_change_requires_review: ["টিউটরের গুরুত্বপূর্ণ পরিবর্তনে আবার যাচাই", "Tutor sensitive change requires review"],
  phone_verification_required: ["ফোন যাচাই বাধ্যতামূলক", "Phone verification required"],
  two_factor_for_users: ["ব্যবহারকারীদের জন্য দুই ধাপের যাচাইকরণ", "Two-step verification for users"],
  two_factor_users_required: ["ব্যবহারকারীদের জন্য বাধ্যতামূলক", "Required for users"],
  totp_window_minutes: ["সংবেদনশীল কাজের যাচাইয়ের মেয়াদ (মিনিট)", "Sensitive-action verification window (minutes)"],
  analytics_enabled: ["Firebase Analytics চালু করুন", "Enable Firebase Analytics"],
  performance_enabled: ["Firebase Performance চালু করুন", "Enable Firebase Performance"],
  cleanup_push_token_stale_days: ["পুরনো পুশ টোকেন মোছা (দিন)", "Delete stale push tokens after (days)"],
  cleanup_sold_image_days: ["বিক্রির পর ছবি মোছা (দিন)", "Delete sold listing images after (days)"],
  cleanup_orphan_upload_hours: ["সেভ না করা আপলোড মোছা (ঘণ্টা)", "Delete unsaved uploads after (hours)"],
  cleanup_notification_read_days: ["ব্যক্তিগত নোটিফিকেশন মোছা (দিন)", "Delete personal notifications after (days)"],
  cleanup_report_resolved_days: ["সমাধান হওয়া রিপোর্ট মোছা (দিন)", "Delete resolved reports after (days)"],
  account_deletion_grace_days: ["অ্যাকাউন্ট মোছার অপেক্ষা (দিন)", "Account deletion grace period (days)"],
};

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

export const HELP: Record<string, [string, string]> = {
  ...HOME_COPY_HELP,
  show_home_stats: [
    "হোমপেজের hero-র নিচে লিস্টিং, শিক্ষার্থী, এলাকা ও সম্পন্ন হাতবদলের সংখ্যা দেখাবে। সংখ্যা এখনো কম থাকলে বন্ধ করে রাখতে পারেন।",
    "Shows listing, student, area and completed exchange counts under the homepage hero. Turn it off while the numbers are still small.",
  ],
  ...RATE_LIMIT_HELP,
  profile_change_cooldown_days: [
    "নাম বদলানোর পর আবার নাম বদলাতে এত দিন অপেক্ষা করতে হবে। এলাকার জন্যও আলাদাভাবে একই নিয়ম। প্রথমবার বসানো সবসময় ফ্রি। ০ দিলে অপেক্ষা বন্ধ থাকবে। অ্যাডমিন বদলে দিলে এই নিয়ম প্রযোজ্য নয়।",
    "After changing their display name, a user waits this many days before changing it again. The same rule applies separately to area changes. The first set is always free. 0 turns the cooldown off. Admin edits bypass it.",
  ],
  totp_window_minutes: [
    "একবার TOTP code দিলে এত মিনিট সংবেদনশীল কাজ (settings save, delete, key দেখা) code ছাড়াই করা যাবে। Default ১৫ মিনিট। বেশি বাড়ালে ঝুঁকি: অন্য কেউ login করা browser পেলে অনেকক্ষণ code ছাড়াই সংবেদনশীল কাজ করতে পারবে। সর্বনিম্ন ৫, সর্বোচ্চ ৪৮০ মিনিট (৮ ঘণ্টা)।",
    "After entering a TOTP code once, sensitive actions (settings save, deletes, key reveal) work without a code for this many minutes. Default 15. Warning: a larger value means anyone who gets the signed-in browser can do sensitive actions without a code for longer. Minimum 5, maximum 480 minutes (8 hours).",
  ],
  buyer_sold_delay_hours: [
    "বিক্রেতা প্রস্তাব গ্রহণ করার পর ক্রেতা এত ঘণ্টা পরে বিক্রি সম্পন্ন করতে পারবেন। বিক্রেতার কোনো অপেক্ষা নেই। ০ দিলে অপেক্ষা বন্ধ থাকবে। সর্বোচ্চ ২৪ ঘণ্টা।",
    "After the seller accepts a proposal, the buyer must wait this many hours before marking the deal sold. The seller never waits. 0 turns the delay off. Maximum 24 hours.",
  ],
  sold_revert_window_days: [
    "বিক্রি সম্পন্ন হওয়ার এত দিনের মধ্যে বিক্রেতা বা অ্যাডমিন লিস্টিং আবার Active করতে পারবেন। Default ৩ দিন, মানে ৭২ ঘণ্টা। এরপর আর ফেরানো যাবে না, কারণ পরে বিক্রি হওয়া লিস্টিংয়ের ছবি মুছে ফেলা হয়। ০ দিলে সময়সীমা থাকবে না। সর্বোচ্চ ৩০ দিন।",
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
    "ডিপ্লয় করা ডোমেইন বা টানেল URL, যেমন https://hatbadal.example.com। Telegram-এর View Product বাটন, ইমেইলের লিংক, sitemap, robots.txt ও llms.txt-এর ঠিকানা এই URL দিয়ে তৈরি হয়। খালি থাকলে NEXTAUTH_URL ব্যবহার হবে। localhost দিলে লিংক শুধু এই মেশিনেই খুলবে, ফোন থেকে খুলবে না।",
    "Deployed domain or tunnel URL, e.g. https://hatbadal.example.com. Telegram View Product buttons, email links, and the sitemap, robots.txt and llms.txt addresses are built from this URL. Empty falls back to NEXTAUTH_URL. A localhost address only opens on this machine, not from a phone.",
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
    "সবার জন্য খোলা পাবলিক টেলিগ্রাম চ্যানেলের আইডি। অনুমোদিত লিস্টিং এখানে পোস্ট হয়, শুধু পাবলিক তথ্য দিয়ে, বিক্রেতার ব্যক্তিগত তথ্য ছাড়া। ঐচ্ছিক: নিচের টগল বন্ধ থাকলে চ্যানেলে কিছুই যাবে না। অ্যাডমিন রিভিউ চ্যাটের আইডি এখানে দেবেন না।",
    "The public Telegram channel ID, open to everyone. Approved listings post here with public info only, never the seller's private details. Optional: with the toggle below off, nothing goes to the channel. Do not put the admin review chat ID here.",
  ],
  telegram_channel_enabled: [
    "চালু থাকলে অনুমোদিত লিস্টিং উপরের পাবলিক চ্যানেলে পোস্ট হবে। বন্ধ থাকলে শুধু অ্যাডমিন রিভিউ চ্যাটে অনুমোদনের মেসেজ যাবে।",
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
    "বিক্রি সম্পন্ন হওয়ার এত দিন পর লিস্টিংয়ের আপলোড করা ছবি স্টোরেজ থেকে মুছে যাবে। লিস্টিংয়ের রেকর্ড ও ইতিহাস থেকে যাবে, ছবির জায়গায় তৈরি কভার দেখাবে। এই দিন বিক্রি ফিরিয়ে Active করার সময়সীমার চেয়ে বেশি রাখুন, নাহলে ফেরানো লিস্টিংয়ে ছবি নাও থাকতে পারে।",
    "Uploaded images are deleted from storage this many days after a sale completes. The listing record and history stay, with the generated cover shown instead. Keep this longer than the sold revert window, otherwise a reverted listing may reopen with no photos.",
  ],
  cleanup_orphan_upload_hours: [
    "ছবি আপলোড করার পর লিস্টিং, ব্লগ, গ্যালারি বা লোগোতে সেভ না করলে সেই ছবি এত ঘণ্টা পর স্টোরেজ থেকে মুছে যাবে। সেভ করা ছবি কখনো মোছা হয় না, মোছার আগে আবার যাচাই করা হয় ছবিটি কোথাও ব্যবহার হচ্ছে কিনা। ০ দিলে এই পরিষ্কার বন্ধ থাকবে। ফর্ম অনেকক্ষণ খোলা রেখে পরে সেভ করলে ছবি আবার আপলোড করতে হতে পারে, তাই ২৪ ঘণ্টার কম না রাখাই ভালো।",
    "A photo that was uploaded but never saved into a listing, blog post, gallery item or the logo/favicon is deleted from storage after this many hours. Saved photos are never deleted, and before deleting the system double-checks that the file is not used anywhere. Set 0 to turn this cleanup off. A form left open longer than this may need its photos uploaded again, so keeping at least 24 hours is safer.",
  ],
  cleanup_notification_read_days: [
    "ব্যক্তিগত নোটিফিকেশন পড়া হোক বা অপঠিত, এত দিন পর দুটোই মুছে যাবে। সিস্টেম নোটিশ কখনো নিজে নিজে মোছা হয় না, মেয়াদ শেষ হলে শুধু ব্যবহারকারীর কাছ থেকে লুকিয়ে থাকে, ইতিহাসে থেকে যায়। ০ দিলে এই পরিষ্কার বন্ধ থাকবে।",
    "Personal notifications are deleted after this many days, whether read or unread. System notices are never auto-deleted; expiry only hides them from users and they stay in history. Set 0 to turn this cleanup off.",
  ],
  cleanup_report_resolved_days: [
    "সমাধান হওয়া বা বাতিল করা রিপোর্ট এত দিন পর মুছে যাবে, যাতে ডাটাবেস পরিষ্কার থাকে। খোলা রিপোর্ট কখনো নিজে নিজে মোছা হয় না। ০ দিলে এই পরিষ্কার বন্ধ থাকবে, তখন রিপোর্ট আজীবন থেকে যাবে।",
    "Resolved or dismissed reports are deleted after this many days, keeping the database clean. Open reports are never auto-deleted. Set 0 to turn this cleanup off, keeping reports forever.",
  ],
  account_deletion_grace_days: [
    "অ্যাকাউন্ট মোছার অনুরোধের পর এত দিন অপেক্ষা করে স্থায়ীভাবে মোছা হবে। এই সময়ে লগইন করলে অ্যাকাউন্ট ফিরিয়ে আনা যাবে, আর লিস্টিংগুলো লুকানো থাকবে। ০ দিলে সাথে সাথে মুছে যাবে। বেশি দিন রাখলে মোছা অ্যাকাউন্টের তথ্য বেশি দিন থেকে যাবে।",
    "After a deletion request, the account is permanently purged this many days later. Signing in during this period offers restore, and listings stay hidden meanwhile. Set 0 to purge immediately. A large value keeps deleted-account data around longer.",
  ],
  upload_max_dimension: [
    "ছবির লম্বা দিকটা (প্রস্থ বা উচ্চতা, যেটা বড়) এই পিক্সেলের বেশি হবে না। ছবি কখনো কাটা হয় না, আসল অনুপাত ঠিক রেখে শুধু ছোট করা হয়।",
    "The longer side (width or height, whichever is bigger) will not exceed this many pixels. Images are never cropped, only shrunk with their original ratio kept.",
  ],
  upload_max_size_kb: [
    "প্রতিটা ছবির ফাইল সাইজ সর্বোচ্চ এত KB হবে। বড় হলে কোয়ালিটি কমিয়ে এই সীমার মধ্যে আনা হবে।",
    "Each image file will be at most this many KB. Quality steps down until it fits.",
  ],
  blog_upload_max_dimension: [
    "শুধু blog-এর cover ও ভেতরের ছবির জন্য। ছবি এই pixel-এর বেশি বড় হবে না, অনুপাত ঠিক রেখে ছোট করা হবে, কাটা হবে না। বড় মান দিলে ছবি ভারী হবে ও পেজ ধীর হতে পারে।",
    "Blog cover and inline images only. Images will not exceed this many pixels; shrunk with ratio kept, never cropped. A large value makes images heavier and pages slower.",
  ],
  blog_upload_max_size_kb: [
    "শুধু blog ছবির file size সর্বোচ্চ এত KB হবে। বড় হলে কোয়ালিটি কমিয়ে এই সীমার মধ্যে আনা হবে।",
    "Blog image files will be at most this many KB. Quality steps down until they fit.",
  ],
  payment_verify_enabled: [
    "চালু থাকলে সাপোর্ট পাতায় TrxID-এর সাথে টাকার পরিমাণও লাগবে এবং যাচাই সার্ভার থেকে হবে।",
    "When on, the support page also asks for the amount and verification runs server-side.",
  ],
  payment_verify_bearer_key: [
    "সার্ভিসের Bearer key লাগলে দিন, না লাগলে খালি রাখুন। এনক্রিপ্ট করে রাখা হয়।",
    "Add the service bearer key only if it needs one. Stored encrypted.",
  ],
  email_notifications_enabled: [
    "এটা মূল সুইচ। বন্ধ থাকলে নিচের toggle যাই থাকুক, কোনো ইমেইল যাবে না। চালু থাকলে শুধু নিচে যেসব ঘটনা চালু করা আছে সেগুলোর ইমেইল যাবে। SMTP সেটআপ না থাকলে ইমেইল যাবে না। ব্যবহারকারী প্রোফাইল থেকে নিজের ইমেইল নোটিফিকেশন বন্ধ করতে পারবেন।",
    "Master switch. When off, no notification email is sent at all, whatever the event toggles below say. When on, only the events switched on below email the user's registered address. No email is sent until SMTP is configured. Users can opt out in their profile.",
  ],
  email_event_new_proposal: [
    "কেউ কোনো লিস্টিংয়ে প্রস্তাব পাঠালে বিক্রেতার নিবন্ধিত ইমেইলে যাবে। এটা সবচেয়ে বেশি ইমেইল খরচ করে, কারণ প্রতিটা প্রস্তাবেই একটা করে যায়।",
    "Sent to the seller when someone sends a proposal on their listing. This uses the most email, one per proposal.",
  ],
  email_event_proposal_accepted: [
    "বিক্রেতা প্রস্তাব গ্রহণ করলে ক্রেতার ইমেইলে যাবে, যাতে সে যোগাযোগের তথ্য দেখতে পারে। সংখ্যায় কম, কিন্তু গুরুত্বপূর্ণ।",
    "Sent to the buyer when the seller accepts their proposal, so they can see the contact details. Few in number, but important.",
  ],
  email_event_tutor_contact: [
    "অভিভাবক টিউটরের সাথে যোগাযোগের অনুরোধ পাঠালে টিউটরের ইমেইলে যাবে।",
    "Sent to the tutor when a guardian sends a contact request.",
  ],
  email_event_tutor_application: [
    "টিউটর অভিভাবকের চাহিদায় আবেদন করলে অভিভাবকের ইমেইলে যাবে।",
    "Sent to the guardian when a tutor applies to their requirement.",
  ],
  email_event_tutor_match: [
    "নতুন টিউটর বা চাহিদা মিলে গেলে দুই পক্ষের ইমেইলে যাবে। মিল অনেক হলে ইমেইলও অনেক যাবে, quota বাঁচাতে এটা বন্ধ রাখা যায়।",
    "Sent when a new tutor or requirement matches. Many matches mean many emails, keep off to save quota.",
  ],
  email_event_listing_approved: [
    "অ্যাডমিন লিস্টিং অনুমোদন করলে বিক্রেতার ইমেইলে যাবে।",
    "Sent to the seller when an admin approves their listing.",
  ],
  email_event_listing_rejected: [
    "অ্যাডমিন লিস্টিং প্রত্যাখ্যান করলে কারণসহ বিক্রেতার ইমেইলে যাবে, যাতে সে ঠিক করে আবার পাঠাতে পারে।",
    "Sent to the seller with the reason when an admin rejects their listing, so they can fix and resubmit.",
  ],
  email_test_max_per_hour: [
    "একজন অ্যাডমিন এক ঘণ্টায় সর্বোচ্চ এতগুলো টেস্ট ইমেইল পাঠাতে পারবেন। ০ দিলে এই সীমা বন্ধ থাকবে। খুব বড় মান দিলে ভুল করে অনেক টেস্ট ইমেইল গিয়ে SMTP quota শেষ হতে পারে।",
    "One admin can send at most this many test emails per hour. Set 0 to disable this limit. A very large value risks burning SMTP quota on test mail.",
  ],
  email_user_max_per_hour: [
    "একজন ব্যবহারকারী এক ঘণ্টায় সর্বোচ্চ এতগুলো নোটিফিকেশন ইমেইল পাবেন। সীমা পার হলে ওই ঘণ্টায় আর ইমেইল যাবে না, তবে সাইটের ভেতরের নোটিফিকেশন ঠিকই যাবে। ০ দিলে এই সীমা বন্ধ থাকবে। খুব বড় মান দিলে একসাথে অনেক ইমেইল গিয়ে SMTP quota শেষ হতে পারে।",
    "One user receives at most this many notification emails per hour. Past the limit, email pauses for that hour while in-app notifications still arrive. Set 0 to disable this limit. A very large value risks burning SMTP quota in a burst.",
  ],
  payment_verify_note: [
    "পেমেন্ট ভেরিফিকেশনের সাথে পাঠানো note লেখাটি বাড়াতে এই লেখা ব্যবহার হয়। দাতা নাম জানালে নাম ও ইমেইলের পরে এটি যোগ হয়। নাম ছাড়া পেমেন্টে এটিই note হিসেবে যায়। অতিরিক্ত কোনো লেখা পাঠাতে না চাইলে খালি রাখুন।",
    "This text extends the note string sent with payment verification. When the donor shares their name, it is appended after the donor name and email. For anonymous payments, it is sent as the note on its own. Leave it empty to send no extra text.",
  ],
  sms_bearer_key: [
    "Relay গেটওয়ের Bearer key। এনক্রিপ্ট করে রাখা হয়, কখনো ব্রাউজারে পাঠানো হয় না।",
    "Bearer key for the Relay gateway. Stored encrypted and never sent to the browser.",
  ],
  tutor_photo_dimension: [
    "টিউটর প্রোফাইলের ছবি শুধু আপলোড হবে, Drive লিংক নয়। ছবি মাঝখান থেকে বর্গ করে ঠিক এই মাপে (প্রস্থ ও উচ্চতা সমান) রাখা হবে। বড় মাপ দিলে ছবি পরিষ্কার হবে, কিন্তু ফাইল বড় হবে।",
    "Tutor profile photos are upload only, no Drive link. The photo is centre-cropped square to exactly this size (width equals height). Larger is clearer but makes bigger files.",
  ],
  tutor_photo_max_size_kb: [
    "টিউটর ছবির ফাইল সর্বোচ্চ এত KB হবে। বড় হলে কোয়ালিটি কমিয়ে এই সীমার মধ্যে আনা হবে। ছোট রাখলে পাতা দ্রুত খুলবে, খুব ছোট রাখলে ছবি ঝাপসা হতে পারে।",
    "Each tutor photo file will be at most this many KB. Quality steps down until it fits. Smaller loads faster; too small can look blurry.",
  ],
  listing_edit_requires_review: [
    "চালু থাকলে অনুমোদিত লিস্টিং সম্পাদনা করলে তা public থেকে লুকিয়ে আবার পর্যালোচনায় যাবে, অনুমোদনের পর ফিরবে। বন্ধ থাকলে সম্পাদনা সরাসরি live থাকবে।",
    "When on, editing an approved listing hides it from the public and sends it back under review until approved again. When off, edits stay live immediately.",
  ],
  tutor_sensitive_change_requires_review: [
    "চালু থাকলে যাচাইকৃত টিউটর বিষয়, ক্লাস, বিশ্ববিদ্যালয়, বিভাগ, অভিজ্ঞতা বা ছবি বদলালে যাচাইকৃত চিহ্ন উঠে প্রোফাইল আবার যাচাইয়ে যাবে। বন্ধ থাকলে পরিবর্তন সরাসরি live থাকবে।",
    "When on, a verified tutor changing subjects, classes, university, department, experience or photo loses the verified mark and goes back to review. When off, changes stay live immediately.",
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

export const PLACEHOLDERS: Record<string, string> = {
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
  payment_verify_pkg: "HatBadal",
  payment_verify_note: "Optional extra note text",
  sms_base_url: "https://example.com",
  sms_send_path: "/api/v1/send-sms",
  sms_bulk_path: "/api/v1/send-bulk",
  sms_bearer_key: "Bearer key",
};

// Allowed ranges for number inputs (the API enforces the same).
export const NUMBER_RANGES: Record<string, [number, number]> = {
  totp_window_minutes: [5, 480],
  email_test_max_per_hour: [0, 1000],
  email_user_max_per_hour: [0, 1000],
  buyer_sold_delay_hours: [0, 24],
  sold_revert_window_days: [0, 30],
  profile_change_cooldown_days: [0, 90],
  ...RATE_LIMIT_UI_RANGES,
  cleanup_push_token_stale_days: [7, 365],
  cleanup_sold_image_days: [1, 365],
  cleanup_orphan_upload_hours: [0, 720],
  cleanup_notification_read_days: [0, 365],
  cleanup_report_resolved_days: [0, 365],
  account_deletion_grace_days: [0, 90],
  upload_max_dimension: [200, 4000],
  upload_max_size_kb: [20, 5000],
  tutor_photo_dimension: [100, 1000],
  tutor_photo_max_size_kb: [5, 200],
  blog_upload_max_dimension: [200, 6000],
  blog_upload_max_size_kb: [20, 5000],
  upload_max_photos: [1, 20],
  upload_quality: [1, 100],
};

export function fieldLabel(key: string, x: (bn: string, en: string) => string) {
  const l = LABELS[key];
  return l ? x(l[0], l[1]) : key;
}
