// HatBodol — the three Site Settings pages (14 Dec 2026 split).
// One settings screen grew too long, so it is now three tabbed
// pages. The permission model is unchanged: site_settings.basic
// opens Site Info + Texts, site_settings.technical opens
// Technical, and the settings API still enforces the segment of
// every key. This module is pure data so the settings UI, the
// redirect page and the global admin search share one mapping.

export type SettingsPageId = "site-info" | "texts" | "technical";

export interface SettingsPageMeta {
  id: SettingsPageId;
  href: string;
  titleBn: string;
  titleEn: string;
  subBn: string;
  subEn: string;
  icon: string;
  permission: "site_settings.basic" | "site_settings.technical";
}

export const SETTINGS_PAGES: SettingsPageMeta[] = [
  {
    id: "site-info",
    href: "/admin/settings/site-info",
    titleBn: "সাইট তথ্য",
    titleEn: "Site Info",
    subBn: "সাইট পরিচয়, লোগো, রং, যোগাযোগ ও অনুদানের মাধ্যম",
    subEn: "Site identity, logo, colours, contact and support payment methods",
    icon: "Info",
    permission: "site_settings.basic",
  },
  {
    id: "texts",
    href: "/admin/settings/texts",
    titleBn: "লেখা",
    titleEn: "Texts",
    subBn: "হোমপেজ ও ফুটারের সব লেখা, বাংলা ও English",
    subEn: "All homepage and footer copy, Bangla and English",
    icon: "PenLine",
    permission: "site_settings.basic",
  },
  {
    id: "technical",
    href: "/admin/settings/technical",
    titleBn: "টেকনিক্যাল",
    titleEn: "Technical",
    subBn: "ক্রেডেনশিয়াল, ইন্টিগ্রেশন, স্টোরেজ, সীমা ও রক্ষণাবেক্ষণ",
    subEn: "Credentials, integrations, storage, limits and maintenance",
    icon: "Settings",
    permission: "site_settings.technical",
  },
];

export function settingsPage(id: SettingsPageId): SettingsPageMeta {
  return SETTINGS_PAGES.find((page) => page.id === id) ?? SETTINGS_PAGES[0];
}

/** Which settings pages an access pair may open, in tab order. */
export function visibleSettingsPages(access: {
  basic: boolean;
  technical: boolean;
}): SettingsPageMeta[] {
  return SETTINGS_PAGES.filter((page) =>
    page.permission === "site_settings.basic"
      ? access.basic
      : access.technical,
  );
}

/** Landing page for /admin/settings and for a direct visit to a
 *  page the caller cannot open: Site Info for a basic grant,
 *  Technical for a technical-only grant, null when neither. */
export function settingsLandingPage(access: {
  basic: boolean;
  technical: boolean;
}): SettingsPageMeta | null {
  return visibleSettingsPages(access)[0] ?? null;
}
