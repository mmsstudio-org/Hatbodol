// HatBodol — public cache tags (see docs/cache.md).
// One tag per public data family. Cached server reads attach
// these with cacheTag(); mutations and the Purge Cache button
// expire them with revalidateTag(tag, { expire: 0 }) through
// src/lib/revalidate-public.ts.

export const CACHE_TAGS = {
  /** Site Settings (copy, colours, logo, socials, donation text). */
  settings: "site-settings",
  /** Homepage + footer copy resolved from Site Settings. */
  homeCopy: "home-copy",
  /** Home stats, category counts and module flags. */
  homeData: "home-data",
  /** Public listing feeds (anonymous cards, favorites overlaid). */
  listings: "public-listings",
  /** Published gallery items. */
  gallery: "public-gallery",
  /** Published blog list. */
  blog: "public-blog",
  /** New books catalogue. */
  newBooks: "public-new-books",
} as const;

export const ALL_PUBLIC_CACHE_TAGS: string[] = Object.values(CACHE_TAGS);
