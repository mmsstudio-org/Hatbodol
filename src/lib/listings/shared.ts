// HatBadal — listing constants, filters and shared selects.
// Split out of src/lib/listings.ts; behaviour unchanged.

import type { ListingSort } from "@/lib/listing-sort";

export const RESERVE_HOURS = 72;
export const REACTIVATE_DAYS = 7;

export interface ListingFilters {
  categoryKey?: string;
  areaId?: string;
  /** Phase 4: restrict the feed to these area ids (module scope). */
  areaIds?: string[];
  status?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: "NEW" | "GOOD" | "FAIR";
  sort?: ListingSort;
  /** Phase 4: Listing.module enum value, e.g. "MESS_SEATS". */
  module?: string;
}

export const sellerSelect = {
  id: true,
  firstName: true, displayName: true,
  name: true,
  image: true,
  phoneVerifiedAt: true,
  confirmedDeals: true, createdAt: true, suspended: true,
};

// Buyer phone is selected only so the proposal mapper can reveal
// it to the seller after accept/reserve. It is never serialized
// for pending proposals or public views.
export const buyerSelect = { ...sellerSelect, phone: true };
