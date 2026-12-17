// HatBadal: shared page metadata for search and social previews.
// Every public page builds its <title>, description, keywords,
// canonical, Open Graph, Twitter and geo tags here, so the nationwide
// Bangladesh focus is applied consistently. Pages pass only what
// is specific to them. Pure functions: no database, safe at build.

import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/seo";

/** Core terms that describe the service. Always included. */
export const CORE_KEYWORDS = [
  "HatBadal",
  "হাতবদল",
  "used books Bangladesh",
  "buy used books Bangladesh",
  "sell used books Bangladesh",
  "second hand books Bangladesh",
  "student marketplace Bangladesh",
  "free community book exchange Bangladesh",
  "volunteer-run marketplace",
  "ফ্রি কমিউনিটি প্ল্যাটফর্ম",
  "freely available books Bangladesh",
  "পুরনো বই",
  "পুরনো বই বিক্রি",
  "বই কেনা বেচা",
];

/** Nationwide terms added on every page so searches such as
 *  "used books Bangladesh" and "tutor Bangladesh" match the site. */
export const NATIONWIDE_KEYWORDS = [
  "used books Bangladesh",
  "buy books Bangladesh",
  "sell books Bangladesh",
  "book market Bangladesh",
  "tutor Bangladesh",
  "home tutor Bangladesh",
  "বাংলাদেশ পুরনো বই",
  "বই বিক্রি বাংলাদেশ",
  "টিউটর বাংলাদেশ",
  "প্রাইভেট টিউটর",
];

export const BANGLADESH_GEO = {
  region: "BD",
  placename: "Bangladesh",
} as const;

export interface PageSeoInput {
  /** Page-specific part, without the brand. Bangla and English. */
  titleBn?: string;
  titleEn?: string;
  /** One clear sentence describing this page. Under ~160 characters. */
  description: string;
  /** Path such as "/listings". Used for the canonical URL. */
  path: string;
  /** Extra page keywords on top of the core and nationwide sets. */
  keywords?: string[];
  /** Set true for private or transactional pages. */
  noindex?: boolean;
  /** Optional absolute or root-relative image for social previews. */
  image?: string;
  /** Module pages add the module's own terms. */
  moduleKeywords?: string[];
}

/** Build the full Next.js Metadata object for one page. */
export function pageMetadata(input: PageSeoInput): Metadata {
  const bn = input.titleBn ?? "";
  const en = input.titleEn ?? "";
  const base = [bn || en, en && bn ? en : ""]
    .filter((p, i, arr) => p && arr.indexOf(p) === i)
    .filter(Boolean)
    .join(" · ");
  // Add the brand once, and only when the title does not already
  // carry it (the home page names it in both languages).
  const title = base.includes(SITE_NAME)
    ? base
    : `${base} · ${SITE_NAME}`;
  const keywords = [
    ...(input.moduleKeywords ?? []),
    ...(input.keywords ?? []),
    ...CORE_KEYWORDS,
    ...NATIONWIDE_KEYWORDS,
  ].filter((k, i, arr) => arr.indexOf(k) === i);
  const image = input.image;
  return {
    title,
    description: input.description,
    keywords,
    alternates: {
      canonical: input.path,
      languages: { "bn-BD": input.path, "en-US": input.path },
    },
    robots: input.noindex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph: {
      type: "website",
      locale: "bn_BD",
      alternateLocale: ["en_US"],
      siteName: SITE_NAME,
      title,
      description: input.description,
      url: input.path,
      ...(image ? { images: [{ url: image, alt: title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: input.description,
      ...(image ? { images: [image] } : {}),
    },
    other: {
      "geo.region": BANGLADESH_GEO.region,
      "geo.placename": BANGLADESH_GEO.placename,
      "content-language": "bn, en",
    },
  };
}
