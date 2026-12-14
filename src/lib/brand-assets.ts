// HatBodol — logo / favicon from Site Settings.
//
// One resolver for every surface: header, mobile drawer, footer,
// login, onboarding, admin chrome, 404, offline, the browser tab
// icon, the apple touch icon, Open Graph / Twitter images and the
// PWA manifest all point at /api/brand/logo or /api/brand/favicon,
// which redirect here. Changing the asset in Site Settings (the
// save purges the settings cache) therefore updates the whole site
// with no code change. Empty or invalid values fall back to the
// bundled logo.

import { getSetting } from "@/lib/site-settings";

export type BrandAsset = "logo" | "favicon";

export const BRAND_FALLBACK = "/logo.png";

const SETTING_KEY: Record<BrandAsset, string> = {
  logo: "logo_url",
  favicon: "favicon_url",
};

/** A usable asset URL: same-site path or http(s) URL. The brand
 *  endpoints themselves and /favicon.ico (which redirects to the
 *  favicon endpoint) are rejected so a stored value can never
 *  create a redirect loop. */
function cleanAssetUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const url = raw.trim();
  if (!url) return null;
  if (url.startsWith("/")) {
    if (url.startsWith("//")) return null;
    if (url === "/favicon.ico") return null;
    if (url.startsWith("/api/brand/")) return null;
    return url;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? url
      : null;
  } catch {
    return null;
  }
}

/** The configured logo/favicon URL, or the bundled fallback when
 *  the setting is empty, invalid, or the database is unreachable
 *  (the site chrome must never break over a missing asset). */
export async function getBrandAssetUrl(asset: BrandAsset): Promise<string> {
  try {
    const raw = await getSetting<unknown>(
      "BASIC",
      SETTING_KEY[asset],
      "",
    );
    return cleanAssetUrl(raw) ?? BRAND_FALLBACK;
  } catch {
    return BRAND_FALLBACK;
  }
}
