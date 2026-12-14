// HatBodol: shared page metadata for search and social previews.
// Every public page builds its <title>, description, keywords,
// canonical, Open Graph, Twitter and geo tags here, so the Bangladesh
// and Mymensingh focus is applied consistently. Pages pass only what
// is specific to them. Pure functions: no database, safe at build.

import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/seo";

/** Core terms that describe the service. Always included. */
export const CORE_KEYWORDS = [
  "HatBodol",
  "হাতবদল",
  "used books Bangladesh",
  "buy used books Bangladesh",
  "sell used books Bangladesh",
  "second hand books Bangladesh",
  "student marketplace Bangladesh",
  "non-profit book exchange Bangladesh",
  "volunteer-run marketplace",
  "অলাভজনক",
  "freely available books Bangladesh",
  "পুরনো বই",
  "পুরনো বই বিক্রি",
  "বই কেনা বেচা",
];

/** Mymensingh terms: the launch city. Added on every page so local
 *  searches such as "used books Mymensingh" match the site. */
export const MYMENSINGH_KEYWORDS = [
  "used books Mymensingh",
  "buy books Mymensingh",
  "sell books Mymensingh",
  "book market Mymensingh",
  "BAU student books",
  "ময়মনসিংহ পুরনো বই",
  "ময়মনসিংহ বই বিক্রি",
  "ময়মনসিংহ মেস",
  "ময়মনসিংহ টিউটর",
];

export const MYMENSINGH_GEO = {
  region: "BD-63",
  placename: "Mymensingh, Bangladesh",
  position: "24.7471;90.4203",
  icbm: "24.7471, 90.4203",
} as const;

export interface PageSeoInput {
  /** Page-specific part, without the brand. Bangla and English. */
  titleBn?: string;
  titleEn?: string;
  /** One clear sentence describing this page. Under ~160 characters. */
  description: string;
  /** Path such as "/listings". Used for the canonical URL. */
  path: string;
  /** Extra page keywords on top of the core and Mymensingh sets. */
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
    ...MYMENSINGH_KEYWORDS,
  ].filter((k, i, arr) => arr.indexOf(k) === i);
  const image = input.image ?? "/opengraph-image";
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
      images: [{ url: image, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: input.description,
      images: [image],
    },
    other: {
      "geo.region": MYMENSINGH_GEO.region,
      "geo.placename": MYMENSINGH_GEO.placename,
      "geo.position": MYMENSINGH_GEO.position,
      ICBM: MYMENSINGH_GEO.icbm,
      "content-language": "bn, en",
    },
  };
}
