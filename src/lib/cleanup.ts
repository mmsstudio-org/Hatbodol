// HatBodol — garbage cleanup: stale push tokens, old sold
// listing images and orphan uploads, plus the shared
// listing-delete helper.
//
// Rules:
// - PushToken rows not seen for the configured days (default 90)
//   are unsubscribed from all_users, then deleted. Batch limited.
// - SOLD / ASSUMED_SOLD listings past the configured days
//   (default 30) have their uploaded images deleted from the
//   storage provider they came from, and the image rows removed,
//   so the page falls back to the generated title cover. The
//   listing record and history stay. Drive images have no file to
//   delete, only the row goes. A storage failure keeps that image
//   row, so the next run retries it; already-cleaned listings have
//   no image rows and are skipped, so runs are idempotent.
// - Listing hard delete removes the listing and every uploaded
//   image file. Failures are counted and audit-logged, never
//   silently swallowed; the StoredFile row stays on failure so
//   the orphan can still be found and deleted later.
//
// - Orphan uploads: StoredFile rows still PENDING past the
//   configured hours (default 24, 0 = off) are deleted from the
//   provider they were uploaded to. SAFETY: before deleting, each
//   file is double-checked against every place that can reference
//   it (listing images, blog cover + content, gallery photo +
//   descriptions, site setting values). A referenced file is
//   marked ATTACHED instead of deleted. Rows from before orphan
//   tracking default to ATTACHED in the schema, so old files are
//   never mass-deleted. Drive-link images have no StoredFile row
//   and are untouched.
// Retention is configurable in Site Settings (TECHNICAL):
// cleanup_push_token_stale_days, cleanup_sold_image_days and
// cleanup_orphan_upload_hours.


// Split into modules under ./cleanup/; this file re-exports the
// public API so existing imports keep working.

export {
  CLEANUP_LISTING_BATCH,
  CLEANUP_ORPHAN_BATCH,
  CLEANUP_TOKEN_BATCH,
  getCleanupRetention,
} from "./cleanup/retention";
export { deleteListingWithImages } from "./cleanup/listing-delete";
export { runCleanup, type CleanupResult } from "./cleanup/run";
