// HatBodol — homepage/footer copy, server side.
// Reads the BASIC Site Settings and merges them over the shipped
// defaults, so the homepage renders the admin copy with no
// client fetch and no flash of old text.
//
// Cached with the Next.js Cache Components model ("use cache"):
// copy changes rarely, so the entry revalidates after 7 days and
// expires after 30. Saving any Site Setting (or pressing Purge
// Cache) expires the site-settings + home-copy tags immediately,
// so an edit shows on the next request. See docs/cache.md.

import { cacheLife, cacheTag } from "next/cache";
import {
  DEFAULT_HOME_COPY,
  HOME_COPY_FIELDS,
  resolveHomeCopy,
  type HomeCopy,
} from "@/lib/home-copy";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { getPublicSettings } from "@/lib/site-settings";

async function getHomeCopyCached(): Promise<HomeCopy> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 604800, expire: 2592000 });
  cacheTag(CACHE_TAGS.settings, CACHE_TAGS.homeCopy);
  return resolveHomeCopy(await getPublicSettings());
}

/**
 * Resolved copy, or the shipped defaults when the database is
 * unreachable. The fallback sits OUTSIDE the cache scope, so a
 * transient database failure is never cached for 7 days: the
 * next request retries the real read.
 */
export async function getHomeCopy(): Promise<HomeCopy> {
  try {
    return await getHomeCopyCached();
  } catch {
    return DEFAULT_HOME_COPY;
  }
}

/** Only the footer fields, for the site-info payload every page loads. */
export async function getFooterCopy(): Promise<HomeCopy> {
  const all = await getHomeCopy();
  const out: HomeCopy = {};
  for (const field of HOME_COPY_FIELDS) {
    if (field.section === "footer" || field.id === "home_about_org_value") {
      out[field.id] = all[field.id];
    }
  }
  return out;
}
