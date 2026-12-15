// HatBodol: SEO helpers (pure, no database).
// Shared by the root layout metadata, the public text routes
// (robots.txt, sitemap.xml, ads.txt, llms.txt, security.txt) and
// the listing detail JSON-LD. Database-backed canonical base
// resolution lives in src/lib/seo-server.ts so the root layout
// never has to read Site Settings while rendering.

export const SITE_NAME = "HatBodol";
export const SITE_NAME_BN = "হাতবদল";
export const SITE_TAGLINE_BN =
  "বই, টিউটর আর পড়াশোনার সব দরকার এক জায়গায়";
export const SITE_TAGLINE_EN =
  "Books, tutors and everything for study in one place";
export const SITE_TITLE_BN = `হাতবদল — ${SITE_TAGLINE_BN}`;
export const SITE_TITLE_EN = `HatBodol — ${SITE_TAGLINE_EN}`;
// Root-layout browser title (Bangla first, like the site itself).
// The landing page carries both language titles in its metadata.
export const SITE_TITLE = SITE_TITLE_BN;
export const SITE_DESCRIPTION =
  "HatBodol (হাতবদল) — books, tutors and everything for study in one place. A non-profit, volunteer-run Bangladesh-based marketplace for students to buy and sell used books and find tutors, face to face, with no commission.";

/** Normalise a configured site address to a bare origin such as
 *  "https://hatbodol.example.com". Accepts a bare domain (https is
 *  assumed, http for localhost), strips any path, query and
 *  trailing slash, and returns "" for anything that is not a
 *  plausible http(s) address. The site is served from the root, so
 *  a path in the setting is a mistake, not a prefix to keep. */
export function normalizeBaseUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  let v = value.trim();
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) {
    const host = v.split(/[/?#]/)[0].toLowerCase();
    const isLocal =
      host === "localhost" ||
      host.startsWith("localhost:") ||
      host.startsWith("127.") ||
      host.startsWith("192.168.") ||
      host.startsWith("10.");
    v = `${isLocal ? "http" : "https"}://${v}`;
  }
  try {
    const url = new URL(v);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    if (!url.hostname) return "";
    // A public canonical host has a dot; localhost is the one
    // dotless host we accept (development).
    if (url.hostname !== "localhost" && !url.hostname.includes(".")) {
      return "";
    }
    return url.origin;
  } catch {
    return "";
  }
}

/** Canonical base from the environment only. The root layout uses
 *  this because layout metadata is static and must not read the
 *  database. Order: NEXTAUTH_URL, then NEXT_PUBLIC_SITE_URL, then
 *  localhost in development. Returns "" in production when neither
 *  env var is set, so callers omit absolute URLs instead of
 *  inventing one. */
export function envBaseUrl(): string {
  const fromEnv =
    normalizeBaseUrl(process.env.NEXTAUTH_URL) ||
    normalizeBaseUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (fromEnv) return fromEnv;
  return process.env.NODE_ENV === "production"
    ? ""
    : "http://localhost:3000";
}

/** Join a path onto a canonical base. With no base the path is
 *  returned as-is (relative), never a guessed host. */
export function absoluteUrl(base: string, path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return base ? `${base}${p}` : p;
}

/** Make a possibly-relative asset URL absolute against the base.
 *  Already-absolute URLs (storage, Drive) pass through unchanged. */
export function absoluteAssetUrl(base: string, url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return absoluteUrl(base, url);
}

/** Normalise a Google AdSense publisher ID to "pub-" plus digits.
 *  Accepts the bare digits, "pub-..." and the "ca-pub-..." form
 *  used in AdSense ad code. Returns null for anything else, so a
 *  mistyped value can never reach ads.txt as a fake ID. Real IDs
 *  carry 16 digits; 10 to 20 is accepted to stay forgiving. */
export function normalizeAdsensePublisherId(
  value: unknown,
): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  if (!v) return null;
  const match = v.match(/^(?:ca-)?(?:pub-)?(\d{10,20})$/);
  return match ? `pub-${match[1]}` : null;
}

/** The ads.txt body. Only a valid configured publisher ID earns
 *  the google.com line; empty or invalid means a comment-only
 *  file, which is valid ads.txt and claims no seller account. */
export function adsTxtBody(publisherId: unknown): string {
  const id = normalizeAdsensePublisherId(publisherId);
  if (!id) {
    return [
      "# HatBodol ads.txt",
      "# No Google AdSense publisher ID is configured yet.",
      "# Set it in Site Settings (Technical, Google AdSense Publisher ID)",
      "# and the authorized seller line will appear here.",
      "",
    ].join("\n");
  }
  return `google.com, ${id}, DIRECT, f08c47fec0942fa0\n`;
}

/** Escape a value for safe embedding in a JSON-LD script tag.
 *  JSON.stringify alone does not stop a "</script>" sequence in
 *  user text from closing the tag early. */
export function jsonLdScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** Organization + WebSite graph for the root layout. URLs are
 *  absolute when a base is known and omitted when it is not.
 *  The SearchAction target uses the real search parameter of
 *  /listings, which is "q" (see ListingsClient). */
export function siteJsonLd(base: string): Record<string, unknown> {
  const organization: Record<string, unknown> = {
    // NGO is a subtype of Organization in schema.org. HatBodol is a
    // non-profit, volunteer-run community project, not a company.
    "@type": ["Organization", "NGO"],
    name: SITE_NAME,
    alternateName: SITE_NAME_BN,
    description: SITE_DESCRIPTION,
    slogan: SITE_TAGLINE_BN,
    knowsAbout: [
      "used books Bangladesh",
      "book exchange",
      "student marketplace",
      "tutor finding",
      "Bangladesh students",
    ],
    areaServed: [{ "@type": "Country", name: "Bangladesh" }],
  };
  const website: Record<string, unknown> = {
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: SITE_NAME_BN,
    inLanguage: ["bn", "en"],
  };
  if (base) {
    organization.url = `${base}/`;
    organization.logo = `${base}/api/brand/logo`;
    // Same 1200x630 card social platforms show for the homepage.
    organization.image = `${base}/opengraph-image`;
    website.url = `${base}/`;
    website.image = `${base}/opengraph-image`;
    website.publisher = { "@type": "Organization", name: SITE_NAME };
    website.potentialAction = {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${base}/listings?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    };
  }
  return {
    "@context": "https://schema.org",
    "@graph": [organization, website],
  };
}

export interface ListingJsonLdInput {
  title: string;
  slug: string;
  status: string;
  price: number;
  description: string;
  condition: string;
  categoryEn?: string | null;
  imageUrls: string[];
}

/** Product/Offer JSON-LD for one public listing. No seller name,
 *  phone or other personal data is included. Callers render this
 *  only for ACTIVE listings; the availability mapping still covers
 *  the other statuses so the builder stays correct on its own. */
export function listingJsonLd(
  base: string,
  listing: ListingJsonLdInput,
): Record<string, unknown> {
  const url = absoluteUrl(base, `/listing/${listing.slug}`);
  const availability =
    listing.status === "ACTIVE"
      ? "https://schema.org/InStock"
      : listing.status === "RESERVED"
        ? "https://schema.org/LimitedAvailability"
        : "https://schema.org/SoldOut";
  const description = listing.description.trim().slice(0, 5000);
  // The generated share card first (the exact image Facebook,
  // WhatsApp and X show), then the listing photos themselves.
  const images = [
    absoluteUrl(base, `/listing/${listing.slug}/opengraph-image`),
    ...listing.imageUrls
      .filter(Boolean)
      .slice(0, 8)
      .map((u) => absoluteAssetUrl(base, u)),
  ];
  const product: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    sku: listing.slug,
    url,
    itemCondition:
      listing.condition === "NEW"
        ? "https://schema.org/NewCondition"
        : "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "BDT",
      price: listing.price,
      availability,
    },
  };
  if (description) product.description = description;
  if (images.length > 0) product.image = images;
  if (listing.categoryEn) product.category = listing.categoryEn;
  return product;
}

/** A plain-text (or XML) response with a sensible shared cache.
 *  These files change rarely; a short browser cache plus a longer
 *  shared cache keeps crawlers fast without hiding a settings
 *  change for long. */
export function textResponse(
  body: string,
  contentType: string,
  cacheControl = "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
): Response {
  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": cacheControl,
    },
  });
}

export const TEXT_CONTENT_TYPE = "text/plain; charset=utf-8";
