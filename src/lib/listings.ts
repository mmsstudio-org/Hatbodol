// HatBadal — listing data access.
// Public listings never expose the seller's name, address or phone;
// only first name, phone-verified status and confirmed-deal count.
// Reserve = Pending Sale for 72 hours. After 72h with no action the
// listing becomes ASSUMED_SOLD and never auto-reactivates; the seller
// can reactivate it within 7 days.

// Split into modules under ./listings/; this file re-exports the
// public API so existing imports keep working.

export {
  REACTIVATE_DAYS,
  RESERVE_HOURS,
  type ListingFilters,
} from "./listings/shared";
export {
  bumpViewCount,
  getListingById,
  getListingBySlug,
  getMyListings,
  getMyListingsPaged,
  getPublicListings,
  getUserActiveListings,
  type MyListingsTab,
} from "./listings/queries";
export {
  SoldMarkTooEarlyError,
  SoldRevertWindowError,
  expireReservedListings,
  closeListing,
  markListingSold,
  reactivateListing,
  releaseListing,
  reserveListing,
  revertSoldListing,
  soldRevertDeadline,
} from "./listings/lifecycle";
export {
  createListing,
  type CreateListingInput,
} from "./listings/create";
