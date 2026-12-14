// HatBodol: robots.txt.
// Public pages are crawlable. Private and account areas (admin,
// API, profile, proposals, my listings, notifications, posting,
// settings, auth, onboarding, TOTP, offline) are disallowed.
// /api/brand/ stays allowed so the logo and favicon endpoints
// remain crawlable for image indexing and link previews; the
// longer Allow rule wins over the /api/ Disallow for those URLs.

import { connection } from "next/server";
import { TEXT_CONTENT_TYPE, textResponse } from "@/lib/seo";
import { getCanonicalBaseUrl } from "@/lib/seo-server";

const DISALLOWED = [
  "/admin",
  "/api/",
  "/profile",
  "/proposals",
  "/my-listings",
  "/notifications",
  "/post",
  "/settings",
  "/login",
  "/onboarding",
  "/totp-challenge",
  "/totp-setup",
  "/offline",
];

export async function GET(request: Request) {
  await connection();
  const base = await getCanonicalBaseUrl(request);
  const lines = [
    "User-agent: *",
    "Allow: /",
    "Allow: /api/brand/",
    ...DISALLOWED.map((path) => `Disallow: ${path}`),
  ];
  if (base) {
    lines.push("", `Sitemap: ${base}/sitemap.xml`);
  }
  lines.push("");
  return textResponse(lines.join("\n"), TEXT_CONTENT_TYPE);
}
