import { connection } from "next/server";
import { getSetting, toBool } from "@/lib/site-settings";
import { getFooterCopy } from "@/lib/home-copy-server";
import { getPublicMarquee } from "@/lib/marquee";
import {
  SOCIAL_KEYS,
  publicSocialLinks,
  type SocialKey,
} from "@/lib/social-links";

export async function GET() {
  await connection();
  const [contactEmail, analyticsEnabled, performanceEnabled, listingEditReview, tutorSensitiveReview, footerCopy, marquee, ...socialValues] =
    await Promise.all([
      getSetting<string>("BASIC", "contact_email", ""),
      getSetting<unknown>("TECHNICAL", "analytics_enabled", true),
      getSetting<unknown>("TECHNICAL", "performance_enabled", true),
      getSetting<unknown>("TECHNICAL", "listing_edit_requires_review", true),
      getSetting<unknown>("TECHNICAL", "tutor_sensitive_change_requires_review", true),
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
    analyticsEnabled: toBool(analyticsEnabled),
    performanceEnabled: toBool(performanceEnabled),
    listingEditRequiresReview: toBool(listingEditReview),
    tutorSensitiveChangeRequiresReview: toBool(tutorSensitiveReview),
    socials: publicSocialLinks(socialRaw),
    // Footer copy from Site Settings (defaults merged server-side).
    copy: footerCopy,
    marquee,
  });
}
