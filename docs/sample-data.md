# HatBadal Sample Data (local development only)

Sample data fills a local/dev database with realistic rows so every
page and admin panel can be tested without real users. It is never
part of the main seed and must never run against production.

## How to run

```bash
npm run db:seed          # main seed first (areas, categories, modules)
npm run db:seed:sample   # sample data on top
```

- The sample script (`prisma/seed-sample.ts`) refuses to run when
  `NODE_ENV=production`.
- It is idempotent: every write is an upsert on a fixed `sample-...`
  id or unique key, so re-running refreshes the same rows instead
  of duplicating them.
- It reuses the existing categories and the Mymensingh Sadar launch
  areas from the main seed. If the area tree is missing, it stops
  and tells you to run `npm run db:seed` first.

### Side effects for local testing

So the sample listings are visible without manual admin clicks, the
sample seed also:

- enables the Mymensingh Sadar ancestor chain (division, district,
  upazila) and its 7 launch areas (BAU Campus, Charpara,
  Ganginarpar, Kachijhuli, Maskanda, Medical College, Town Hall);
- turns every module flag on (books, new books, mess seats,
  household items, giveaway, book swap, mess leaving bundle).

Turn any of these back off in Admin > Areas and Admin > Modules.
Nothing else in site settings is touched.

## What it creates

- **Users** (no sample admin account):
  `sample+seller@hatbadal.test`, `sample+buyer@hatbadal.test`,
  `sample+buyer2@hatbadal.test`, with `[Sample]` names, sample
  phone numbers and completed onboarding in launch areas.
- **Listings** across modules and statuses: books (active, in
  review, reserved, sold, rejected with a review note), a new-book
  listing plus new-book inventory rows, a mess seat, a household
  item, a giveaway, a book swap and a mess-leaving bundle.
- **Proposals**: pending, declined with a seller reason,
  accepted/reserved (the reserved listing points at it), and done
  on the sold listing.
- **Favorites, one open report, notifications** (new proposal,
  reserved, listing approved/rejected, donation verified).
  Notifications are in-app rows only; no push is sent (see
  `docs/firebase-push.md`).
- **Blog**: one published post and one draft.
- **Gallery**: one published photo, one hidden photo and one
  unpublished sample video placeholder.
- **Donations**: two verified (one named, one anonymous) and one
  pending, with `SAMPLETRX001` style transaction ids.

## How to identify sample rows

Every sample row is marked at least one of these ways:

- id starts with `sample-` (for example `sample-listing-book-active`);
- email is `sample+...@hatbadal.test`;
- title or name starts with `[Sample]`;
- listing/blog slug starts with `sample-`;
- donation transaction id starts with `SAMPLETRX`.

## Cleanup

Deleting the sample users alone is not enough: listings, proposals,
blog posts, reports and donations reference them without cascade.
Delete in foreign-key order. On a local/dev database only:

```sql
-- LOCAL / DEV DATABASE ONLY. Never run this on production.
UPDATE "Listing" SET "reservedProposalId" = NULL WHERE id LIKE 'sample-%';
DELETE FROM "Notification" WHERE id LIKE 'sample-%';
DELETE FROM "Favorite" WHERE "userId" LIKE 'sample-%' OR "listingId" LIKE 'sample-%';
DELETE FROM "Report" WHERE id LIKE 'sample-%';
DELETE FROM "Proposal" WHERE id LIKE 'sample-%';
DELETE FROM "Listing" WHERE id LIKE 'sample-%';
DELETE FROM "BlogPost" WHERE id LIKE 'sample-%';
DELETE FROM "Donation" WHERE id LIKE 'sample-%';
DELETE FROM "GalleryItem" WHERE id LIKE 'sample-%';
DELETE FROM "NewBook" WHERE id LIKE 'sample-%';
DELETE FROM "User" WHERE id LIKE 'sample-%';
```

The enabled areas and module flags stay as they are; turn them off
in Admin > Areas / Admin > Modules if you want the fresh-seed state.

The alternative on a throwaway dev database is to reset the whole
database and re-run the main seed. **Never force-reset a production
database** (`prisma migrate reset`, `db push --force-reset` or
dropping tables): that deletes real users, listings and donations,
and there is no undo. If sample data ever lands in production by
mistake, use the targeted SQL above with a backup taken first.
