// HatBadal — multiple storage providers (fix batch 5).
// Storage config is a dynamic admin-edited list in Site Settings >
// Storage, stored as one TECHNICAL setting (storage_providers, a
// JSON string), like the donation payment methods. Each entry is
// one S3-compatible bucket: Cloudflare R2, Neon Storage, AWS S3 or
// any generic S3-compatible store — all speak the same S3 API, so
// only endpoint / region / bucket / keys differ.
//
// Exactly ONE entry is active for new uploads. Switching the active
// entry affects only new uploads; files already stored remember
// their provider id (ListingImage.storageProviderId, StoredFile),
// so deletes and usage always hit the right bucket.
//
// Deleting a provider is a soft delete (fix batch 5 addition):
// the entry is marked deletedAt and sits in a trash section for
// 30 days (Super Admin only, 2FA-gated, warning modal in the UI).
// A trashed provider receives no uploads and its files cannot be
// deleted through it until it is restored; after 30 days it is
// purged permanently when storage settings are loaded. The active
// provider cannot be deleted at all — activate another one first.
//
// Access keys inside the JSON are encrypted at rest with
// ENCRYPTION_KEY (same helpers as secret settings). They are
// decrypted server-side only; the settings API returns them
// decrypted to a caller with the technical permission, exactly
// like other secret settings, so the eye button can reveal them.

// Split into modules under ./storage-providers/; this file
// re-exports the public API so existing imports keep working.

export {
  STORAGE_PROVIDER_TYPES,
  enforceOneActive,
  isProviderConfigured,
  parseStorageProviders,
  serializeStorageProviders,
  type StorageProvider,
  type StorageProviderType,
} from "./storage-providers/parse";
export {
  getActiveStorageProvider,
  getAllStorageProviders,
  getStorageProviderById,
  getStorageProviders,
  saveStorageProviders,
  validateStorageProviders,
  type ValidateResult,
} from "./storage-providers/store";
export {
  TRASH_DAYS,
  purgeExpiredTrashProviders,
  purgeStorageProvider,
  restoreStorageProvider,
  trashStorageProvider,
  type ProviderActionResult,
} from "./storage-providers/trash";
export {
  BLOG_UPLOAD_DIMENSION_RANGE,
  BLOG_UPLOAD_SIZE_KB_RANGE,
  DEFAULT_UPLOAD_LIMITS,
  TUTOR_PHOTO_DIMENSION_RANGE,
  TUTOR_PHOTO_SIZE_KB_RANGE,
  UPLOAD_DIMENSION_RANGE,
  UPLOAD_SIZE_KB_RANGE,
  getUploadLimits,
  type UploadLimits,
} from "./storage-providers/upload-limits";
