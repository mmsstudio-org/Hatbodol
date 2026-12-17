# HatBadal Cache

Public pages are cached for a long time and expired the moment
the underlying data changes. There are three layers:

1. **Site Settings in memory** (`src/lib/site-settings.ts`):
   settings are read from the database once and kept for up to
   7 days. Saving a setting, or pressing **Purge Cache** in
   Site Settings, clears it immediately.
2. **Next.js Cache Components** (`"use cache"`): homepage and
   footer copy, home stats, category counts, module flags,
   listing feeds, gallery, blog list and the new books
   catalogue are cached server reads with tags (see the table).
3. **React Query on the client**: each page reuses its fetched
   data while navigating, so back-and-forth visits do not
   refetch.

## Lifetimes

| Data | Tag(s) | Stale | Revalidate | Expire |
| --- | --- | --- | --- | --- |
| Homepage + footer copy | `site-settings`, `home-copy` | 1 hour | 7 days | 30 days |
| Home stats, categories, module flags | `home-data` (+ `public-listings` where counts are involved) | 5 minutes | 1 day | 7 days |
| Listing feeds (anonymous cards) | `public-listings`, `home-data` | 5 minutes | 1 day | 7 days |
| Gallery | `public-gallery`, `home-data` | 5 minutes | 1 day | 7 days |
| Blog list | `public-blog` | 5 minutes | 1 day | 7 days |
| New books catalogue | `public-new-books`, `home-data` | 5 minutes | 1 day | 7 days |

The lifetimes are only a backstop for changes made outside the
app (for example a direct database edit). Every change made
through the app expires its tags immediately, so the next
request already sees the new data.

## How expiry works

- **Any database write** to a public model (listing, category,
  module flag, blog post, gallery item, new book, area, site
  setting, or a user being created or deleted) expires the
  matching tags. This is one Prisma query hook in
  `src/lib/db.ts`, so admin routes, MCP tools, the Telegram
  webhook, cron jobs and cleanup are all covered without each
  caller remembering to purge. A listing view-count bump is
  not a public change and expires nothing.
- **Saving Site Settings** (including logo/favicon upload and
  the MCP `site_settings_update` tool) expires the settings
  and home-copy tags, so edited homepage copy shows at once.
- **Purge Cache** (Site Settings, top right) clears the
  in-memory settings cache and expires every public tag:
  settings, home copy, home data, listings, gallery, blog and
  new books. Use it after a direct database edit, or whenever
  the public site looks stale for any reason.

## What is never cached

- Personal data: favorites are overlaid on the cached
  anonymous listing cards per viewer, and profile, proposals,
  notifications and admin data are always read fresh.
- Text searches: a search query is a one-off variant, so
  listings, blog and new books searches read the database
  directly instead of filling the cache.
- Secrets: TECHNICAL settings never enter a cached public
  read. Only BASIC copy reaches the homepage and footer.

## Homepage rendering

The homepage shell prerenders at build time; the copy streams
in at request time from the cached read (a dynamic hole behind
`Suspense` in `src/app/(shop)/page.tsx`). The build therefore
never needs the database, and a database outage at runtime
falls back to the shipped default copy for that request only,
without caching the fallback.

## Verifying

1. Open the homepage, then edit any homepage text in
   Admin > Site Settings (for example the hero headline) and
   save. Reload the homepage: the new text shows immediately.
2. Approve a listing in Admin > Review, then reload the
   homepage and `/listings`: the listing and the counts are
   already updated.
3. Publish a blog post or gallery item: the blog list, the
   gallery and the homepage gallery section update on reload.
4. Press **Purge Cache** in Site Settings and reload: every
   public section re-reads from the database once, then
   caches again.
