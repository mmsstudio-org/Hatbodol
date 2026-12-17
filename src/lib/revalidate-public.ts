// HatBadal — expire public cache tags after a mutation.
// Route handlers and MCP tools call this so a change is visible
// on the next request instead of after the long cache lifetime.
// { expire: 0 } is the immediate-expiry form for calls made
// outside a Server Action (see the Next.js revalidateTag guide
// in node_modules/next/dist/docs). A failure here must never
// fail the mutation itself, so errors are swallowed: the entry
// still expires on its own lifetime, and Purge Cache in Site
// Settings clears everything on demand.

import { revalidateTag } from "next/cache";
import { ALL_PUBLIC_CACHE_TAGS, CACHE_TAGS } from "@/lib/cache-tags";

export { CACHE_TAGS };

export function revalidatePublic(...tags: string[]): void {
  for (const tag of tags) {
    try {
      revalidateTag(tag, { expire: 0 });
    } catch {
      // Outside a request scope (for example a script): nothing
      // to expire in this process.
    }
  }
}

/** Settings changed: copy and everything derived from settings. */
export function revalidateSettings(): void {
  revalidatePublic(CACHE_TAGS.settings, CACHE_TAGS.homeCopy);
}

/** A listing became public, changed or left the public feed. */
export function revalidateListings(): void {
  revalidatePublic(CACHE_TAGS.listings, CACHE_TAGS.homeData);
}

/** Purge Cache button: every public cache family at once. */
export function revalidateAllPublic(): void {
  revalidatePublic(...ALL_PUBLIC_CACHE_TAGS);
}
