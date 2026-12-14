// HatBodol — rate limit setting definitions, shared by Site
// Settings defaults, the admin settings form and the server
// limiter. Every limit is per hour unless the key says daily.
// A value of 0 turns that one limit OFF (unlimited). That is an
// explicit admin choice, never a default: every default below is
// a real limit. Very high values are allowed up to each max.

export interface RateLimitField {
  key: string;
  group: "otp" | "api";
  labelBn: string;
  labelEn: string;
  helpBn: string;
  helpEn: string;
  defaultValue: number;
  min: number;
  max: number;
}

const OFF_BN = " ০ দিলে এই সীমা বন্ধ থাকবে।";
const OFF_EN = " 0 turns this limit off.";

function field(
  key: string,
  group: "otp" | "api",
  labelBn: string,
  labelEn: string,
  helpBn: string,
  helpEn: string,
  defaultValue: number,
  max: number,
): RateLimitField {
  return {
    key,
    group,
    labelBn,
    labelEn,
    helpBn: helpBn + OFF_BN,
    helpEn: helpEn + OFF_EN,
    defaultValue,
    min: 0,
    max,
  };
}

export const RATE_LIMIT_FIELDS: RateLimitField[] = [
  field(
    "otp_phone_hourly_limit", "otp",
    "এক নম্বরে প্রতি ঘণ্টায় OTP",
    "OTP per phone number per hour",
    "একই ফোন নম্বরে এক ঘণ্টায় সর্বোচ্চ এতবার কোড পাঠানো যাবে, সব অ্যাকাউন্ট মিলিয়ে। SMS খরচ বাঁচাতে এই সীমা জরুরি।",
    "Maximum codes sent to the same phone number in one hour, across all accounts. This protects the SMS quota.",
    3, 20,
  ),
  field(
    "otp_phone_daily_limit", "otp",
    "এক নম্বরে প্রতিদিন OTP",
    "OTP per phone number per day",
    "একই ফোন নম্বরে ২৪ ঘণ্টায় সর্বোচ্চ এতবার কোড পাঠানো যাবে। একই সীমা এক অ্যাকাউন্টের জন্যও প্রযোজ্য।",
    "Maximum codes sent to the same phone number in 24 hours. The same limit also applies per account.",
    5, 50,
  ),
  field(
    "otp_ip_hourly_limit", "otp",
    "এক IP থেকে প্রতি ঘণ্টায় OTP",
    "OTP per IP address per hour",
    "একই IP ঠিকানা থেকে এক ঘণ্টায় সর্বোচ্চ এতবার কোড চাওয়া যাবে, নম্বর যেটাই হোক।",
    "Maximum code requests from the same IP address in one hour, whatever the number.",
    10, 100,
  ),
  field(
    "rate_limit_auth_user_per_hour", "api",
    "লগইন যাচাই: প্রতি ব্যবহারকারী / ঘণ্টা",
    "Auth checks: per user per hour",
    "দুই ধাপের কোড যাচাই ও OTP কোড মেলানোর চেষ্টা, প্রতি ব্যবহারকারী প্রতি ঘণ্টা।",
    "Two-step code checks and OTP confirm attempts, per user per hour.",
    30, 500,
  ),
  field(
    "rate_limit_auth_ip_per_hour", "api",
    "লগইন যাচাই: প্রতি IP / ঘণ্টা",
    "Auth checks: per IP per hour",
    "সাইন-ইন চেষ্টা ও কোড যাচাই, প্রতি IP প্রতি ঘণ্টা।",
    "Sign-in attempts and code checks, per IP per hour.",
    60, 1000,
  ),
  field(
    "rate_limit_proposal_user_per_hour", "api",
    "প্রস্তাব পাঠানো: প্রতি ব্যবহারকারী / ঘণ্টা",
    "Send proposal: per user per hour",
    "একজন ব্যবহারকারী এক ঘণ্টায় সর্বোচ্চ এতটি প্রস্তাব পাঠাতে পারবেন। দৈনিক সীমা আলাদাভাবে Limits থেকে আসে।",
    "Maximum proposals one user can send in an hour. The daily limit still comes from Limits.",
    20, 500,
  ),
  field(
    "rate_limit_proposal_ip_per_hour", "api",
    "প্রস্তাব পাঠানো: প্রতি IP / ঘণ্টা",
    "Send proposal: per IP per hour",
    "একই IP থেকে এক ঘণ্টায় সর্বোচ্চ এতটি প্রস্তাব পাঠানো যাবে।",
    "Maximum proposals sent from the same IP in an hour.",
    60, 1000,
  ),
  field(
    "rate_limit_listing_user_per_hour", "api",
    "বিজ্ঞাপন পোস্ট: প্রতি ব্যবহারকারী / ঘণ্টা",
    "Post listing: per user per hour",
    "একজন ব্যবহারকারী এক ঘণ্টায় সর্বোচ্চ এতটি বিজ্ঞাপন পোস্ট করতে পারবেন। সাপ্তাহিক সীমা আলাদাভাবে প্রযোজ্য।",
    "Maximum listings one user can post in an hour. The weekly limit still applies.",
    10, 200,
  ),
  field(
    "rate_limit_listing_ip_per_hour", "api",
    "বিজ্ঞাপন পোস্ট: প্রতি IP / ঘণ্টা",
    "Post listing: per IP per hour",
    "একই IP থেকে এক ঘণ্টায় সর্বোচ্চ এতটি বিজ্ঞাপন পোস্ট করা যাবে।",
    "Maximum listings posted from the same IP in an hour.",
    30, 500,
  ),
  field(
    "rate_limit_report_user_per_hour", "api",
    "রিপোর্ট: প্রতি ব্যবহারকারী / ঘণ্টা",
    "Reports: per user per hour",
    "একজন ব্যবহারকারী এক ঘণ্টায় সর্বোচ্চ এতটি রিপোর্ট করতে পারবেন।",
    "Maximum reports one user can file in an hour.",
    10, 200,
  ),
  field(
    "rate_limit_report_ip_per_hour", "api",
    "রিপোর্ট: প্রতি IP / ঘণ্টা",
    "Reports: per IP per hour",
    "একই IP থেকে এক ঘণ্টায় সর্বোচ্চ এতটি রিপোর্ট করা যাবে।",
    "Maximum reports filed from the same IP in an hour.",
    30, 500,
  ),
  field(
    "rate_limit_donation_user_per_hour", "api",
    "অনুদান যাচাই: প্রতি ব্যবহারকারী / ঘণ্টা",
    "Donation verify: per user per hour",
    "একজন ব্যবহারকারী এক ঘণ্টায় সর্বোচ্চ এতবার TrxID যাচাই করতে পারবেন।",
    "Maximum TrxID verification attempts one user can make in an hour.",
    10, 200,
  ),
  field(
    "rate_limit_donation_ip_per_hour", "api",
    "অনুদান যাচাই: প্রতি IP / ঘণ্টা",
    "Donation verify: per IP per hour",
    "একই IP থেকে এক ঘণ্টায় সর্বোচ্চ এতবার TrxID যাচাই করা যাবে। বেনামি অনুদানেও এই সীমা প্রযোজ্য।",
    "Maximum TrxID verification attempts from the same IP in an hour. This also covers anonymous donations.",
    30, 500,
  ),
  field(
    "rate_limit_favorite_user_per_hour", "api",
    "পছন্দ যোগ/সরানো: প্রতি ব্যবহারকারী / ঘণ্টা",
    "Favorite toggle: per user per hour",
    "একজন ব্যবহারকারী এক ঘণ্টায় সর্বোচ্চ এতবার পছন্দ যোগ বা সরাতে পারবেন।",
    "Maximum favorite add/remove taps one user can make in an hour.",
    120, 2000,
  ),
  field(
    "rate_limit_favorite_ip_per_hour", "api",
    "পছন্দ যোগ/সরানো: প্রতি IP / ঘণ্টা",
    "Favorite toggle: per IP per hour",
    "একই IP থেকে এক ঘণ্টায় সর্বোচ্চ এতবার পছন্দ যোগ বা সরানো যাবে।",
    "Maximum favorite add/remove taps from the same IP in an hour.",
    300, 5000,
  ),
  field(
    "rate_limit_upload_user_per_hour", "api",
    "ছবি আপলোড: প্রতি ব্যবহারকারী / ঘণ্টা",
    "Image upload: per user per hour",
    "একজন ব্যবহারকারী এক ঘণ্টায় সর্বোচ্চ এতটি ছবি আপলোড করতে পারবেন।",
    "Maximum images one user can upload in an hour.",
    60, 1000,
  ),
  field(
    "rate_limit_tutor_user_per_hour", "api",
    "টিউটর কাজ: প্রতি ব্যবহারকারী / ঘণ্টা",
    "Tutor actions: per user per hour",
    "টিউটর প্রোফাইল, যোগাযোগের অনুরোধ, আবেদন ও ফি যাচাই, প্রতি ব্যবহারকারী প্রতি ঘণ্টা।",
    "Tutor profile saves, contact requests, applications and fee verification, per user per hour.",
    30, 500,
  ),
  field(
    "rate_limit_tutor_ip_per_hour", "api",
    "টিউটর কাজ: প্রতি IP / ঘণ্টা",
    "Tutor actions: per IP per hour",
    "একই IP থেকে এক ঘণ্টায় সর্বোচ্চ এতটি টিউটর-সংক্রান্ত কাজ করা যাবে।",
    "Maximum tutor actions from the same IP in one hour.",
    90, 1000,
  ),
  field(
    "rate_limit_upload_ip_per_hour", "api",
    "ছবি আপলোড: প্রতি IP / ঘণ্টা",
    "Image upload: per IP per hour",
    "একই IP থেকে এক ঘণ্টায় সর্বোচ্চ এতটি ছবি আপলোড করা যাবে।",
    "Maximum images uploaded from the same IP in an hour.",
    120, 2000,
  ),
];

export const RATE_LIMIT_SETTING_DEFAULTS: Record<string, number> =
  Object.fromEntries(RATE_LIMIT_FIELDS.map((f) => [f.key, f.defaultValue]));

export const RATE_LIMIT_RANGES: Record<string, { min: number; max: number }> =
  Object.fromEntries(
    RATE_LIMIT_FIELDS.map((f) => [f.key, { min: f.min, max: f.max }]),
  );
