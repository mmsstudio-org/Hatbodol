// HatBodol: SEO helpers that read Site Settings (server only).
// The public text routes (robots.txt, sitemap.xml, ads.txt,
// llms.txt, security.txt) and the listing page resolve the
// canonical base through here. Every read is failure-tolerant: a
// database problem must never break these routes, so each helper
// falls back instead of throwing.

import { getSetting } from "@/lib/site-settings";
import {
  TEXT_CONTENT_TYPE,
  absoluteUrl,
  envBaseUrl,
  normalizeBaseUrl,
  textResponse,
} from "@/lib/seo";

/** The canonical base URL, without a trailing slash.
 *  Order: TECHNICAL site_public_url, then the older site_url key,
 *  then NEXTAUTH_URL / NEXT_PUBLIC_SITE_URL, then the origin of
 *  the current request, then localhost in development only.
 *  Configure site_public_url in production so sitemap and robots
 *  URLs never depend on the request host. */
export async function getCanonicalBaseUrl(
  request?: Request,
): Promise<string> {
  for (const key of ["site_public_url", "site_url"]) {
    try {
      const value = await getSetting<unknown>("TECHNICAL", key, "");
      const normalized = normalizeBaseUrl(value);
      if (normalized) return normalized;
    } catch {
      // Settings unavailable: fall through to the next source.
    }
  }
  const fromEnv =
    normalizeBaseUrl(process.env.NEXTAUTH_URL) ||
    normalizeBaseUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (fromEnv) return fromEnv;
  if (request) {
    try {
      return new URL(request.url).origin;
    } catch {
      // Unparsable request URL: fall through to the dev default.
    }
  }
  // Development only: localhost. Production with nothing
  // configured and no request gets "", and callers omit URLs.
  return envBaseUrl();
}

/** The configured AdSense publisher ID, raw as stored. Validation
 *  and normalisation happen in adsTxtBody, so an invalid stored
 *  value produces a comment-only ads.txt, never a fake line. */
export async function getAdsensePublisherId(): Promise<string> {
  try {
    const value = await getSetting<unknown>(
      "TECHNICAL",
      "adsense_publisher_id",
      "",
    );
    return typeof value === "string" ? value : "";
  } catch {
    return "";
  }
}

/** The public contact email from BASIC settings, or "" when unset
 *  or not shaped like an email address. This address is already
 *  public in the footer; security.txt reuses it on purpose. */
export async function getContactEmail(): Promise<string> {
  try {
    const value = await getSetting<unknown>("BASIC", "contact_email", "");
    if (typeof value !== "string") return "";
    const email = value.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
  } catch {
    return "";
  }
}

/** The security.txt body (RFC 9116), shared by
 *  /.well-known/security.txt and the /security.txt alias.
 *  Contact is the public contact email when one is set, otherwise
 *  the support page. Renew Expires before 2027-12-13; see
 *  docs/seo.md. */
export async function securityTxtResponse(
  request: Request,
): Promise<Response> {
  const [base, contactEmail] = await Promise.all([
    getCanonicalBaseUrl(request),
    getContactEmail(),
  ]);
  const contact = contactEmail
    ? `mailto:${contactEmail}`
    : absoluteUrl(base, "/support");
  const lines = [
    `Contact: ${contact}`,
    "Expires: 2027-12-13T00:00:00.000Z",
    "Preferred-Languages: bn, en",
  ];
  if (base) {
    lines.push(`Canonical: ${base}/.well-known/security.txt`);
  }
  lines.push("");
  return textResponse(lines.join("\n"), TEXT_CONTENT_TYPE);
}
