// Site Settings sections for the global admin search. Ids match
// the `settings-<id>` anchors in AdminSettings; segment decides
// which permission a result needs (basic vs technical), matching
// what the settings page itself would render for that user.

export const SETTINGS_SEARCH_ENTRIES: {
  id: string;
  titleBn: string;
  titleEn: string;
  segment: "BASIC" | "TECHNICAL";
  keywords: string;
}[] = [
  { id: "identity", titleBn: "সাইট পরিচয়", titleEn: "Site identity", segment: "BASIC", keywords: "site title name নাম শিরোনাম" },
  { id: "social", titleBn: "সোশ্যাল ও যোগাযোগ", titleEn: "Social & contact", segment: "BASIC", keywords: "facebook youtube linkedin instagram telegram email contact" },
  { id: "colours", titleBn: "রং", titleEn: "Colours", segment: "BASIC", keywords: "color colour accent background রঙ" },
  { id: "logo", titleBn: "লোগো / ফেভিকন", titleEn: "Logo / Favicon", segment: "BASIC", keywords: "logo favicon brand" },
  { id: "proposals", titleBn: "প্রস্তাব", titleEn: "Proposals", segment: "TECHNICAL", keywords: "meetup sold delay revert window প্রস্তাব সাক্ষাৎ" },
  { id: "donations", titleBn: "ডোনেশন", titleEn: "Donations", segment: "BASIC", keywords: "bkash nagad payment methods support অনুদান" },
  { id: "payment-verification", titleBn: "পেমেন্ট ভেরিফিকেশন", titleEn: "Payment Verification", segment: "TECHNICAL", keywords: "trxid verify mms payment" },
  { id: "sms-gateway", titleBn: "SMS গেটওয়ে", titleEn: "SMS Gateway", segment: "TECHNICAL", keywords: "sms relay otp gateway" },
  { id: "telegram", titleBn: "টেলিগ্রাম", titleEn: "Telegram", segment: "TECHNICAL", keywords: "telegram bot webhook chat channel public url" },
  { id: "seo", titleBn: "SEO ও বিজ্ঞাপন", titleEn: "SEO & ads", segment: "TECHNICAL", keywords: "seo adsense ads.txt publisher" },
  { id: "push", titleBn: "পুশ নোটিফিকেশন", titleEn: "Push notifications", segment: "TECHNICAL", keywords: "push firebase broadcast notification" },
  { id: "analytics", titleBn: "অ্যানালিটিক্স", titleEn: "Analytics", segment: "TECHNICAL", keywords: "analytics performance firebase" },
  { id: "cleanup", titleBn: "পরিষ্কার", titleEn: "Cleanup", segment: "TECHNICAL", keywords: "cleanup retention delete orphan token image" },
  { id: "smtp", titleBn: "SMTP", titleEn: "SMTP", segment: "TECHNICAL", keywords: "smtp email mail server" },
  { id: "storage", titleBn: "স্টোরেজ", titleEn: "Storage", segment: "TECHNICAL", keywords: "storage upload s3 r2 neon image limit drive" },
  { id: "phone", titleBn: "ফোন", titleEn: "Phone", segment: "TECHNICAL", keywords: "phone verification otp limit ফোন" },
  { id: "twofa", titleBn: "দুই ধাপের যাচাইকরণ", titleEn: "Two-step verification", segment: "TECHNICAL", keywords: "2fa totp two factor" },
  { id: "profile-rules", titleBn: "প্রোফাইলের নিয়ম", titleEn: "Profile rules", segment: "TECHNICAL", keywords: "name area cooldown profile" },
  { id: "rate-limits", titleBn: "রেট লিমিট ও নিরাপত্তা", titleEn: "Rate limits & security", segment: "TECHNICAL", keywords: "rate limit security ddos" },
  { id: "remote-config", titleBn: "Remote Config ডকুমেন্টেশন", titleEn: "Remote Config docs", segment: "TECHNICAL", keywords: "remote config maintenance firebase" },
];
