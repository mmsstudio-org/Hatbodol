import { connection } from "next/server";
import { getSetting, toBool } from "@/lib/site-settings";
import { getFooterCopy } from "@/lib/home-copy-server";
import { getPublicMarquee } from "@/lib/marquee";
import { getSmtpConfig } from "@/lib/smtp";
import {
  SOCIAL_KEYS,
  publicSocialLinks,
  type SocialKey,
} from "@/lib/social-links";

export async function GET() {
  await connection();
  const [contactEmail, showHomeStats, analyticsEnabled, performanceEnabled, listingEditReview, tutorSensitiveReview, emailNotifications, smtpConfig, footerCopy, marquee, ...socialValues] =
    await Promise.all([
      getSetting<string>("BASIC", "contact_email", ""),
      getSetting<unknown>("BASIC", "show_home_stats", true),
      getSetting<unknown>("TECHNICAL", "analytics_enabled", true),
      getSetting<unknown>("TECHNICAL", "performance_enabled", true),
      getSetting<unknown>("TECHNICAL", "listing_edit_requires_review", true),
      getSetting<unknown>("TECHNICAL", "tutor_sensitive_change_requires_review", true),
      getSetting<unknown>("TECHNICAL", "email_notifications_enabled", false),
      getSmtpConfig(),
      getFooterCopy(),
      getPublicMarquee(),
      ...SOCIAL_KEYS.map((key) => getSetting<string>("BASIC", key, "")),
    ]);
  const socialRaw: Partial<Record<SocialKey, unknown>> = {};
  SOCIAL_KEYS.forEach((key, i) => {
    socialRaw[key] = socialValues[i];
  });
  return Response.json({
    contactEmail: contactEmail.trim() || null,
    showHomeStats: toBool(showHomeStats),
    analyticsEnabled: toBool(analyticsEnabled),
    performanceEnabled: toBool(performanceEnabled),
    listingEditRequiresReview: toBool(listingEditReview),
    tutorSensitiveChangeRequiresReview: toBool(tutorSensitiveReview),
    // True only when the admin toggle is on AND SMTP is fully
    // configured, so public copy never promises email that
    // cannot be sent.
    emailNotificationsEnabled:
      toBool(emailNotifications) && smtpConfig.missing.length === 0,
    socials: publicSocialLinks(socialRaw),
    // Footer copy from Site Settings (defaults merged server-side).
    copy: footerCopy,
    marquee,
  });
}
