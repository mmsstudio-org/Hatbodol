// HatBodol — one listing sort set for every list surface.
// Admin listings, review queue, public feed, module lists and my
// listings all speak these values, so a sort chosen anywhere means
// the same order everywhere. Server routes parse with parseSort
// (unknown values fall back to newest, never an error) and order
// with listingOrderBy. Secondary keys keep pagination stable when
// prices or titles tie.

export const LISTING_SORTS = [
  "newest",
  "oldest",
  "price_asc",
  "price_desc",
  "title_asc",
] as const;

export type ListingSort = (typeof LISTING_SORTS)[number];

/** [value, Bangla label, English label] for select options. */
export const LISTING_SORT_OPTIONS: [ListingSort, string, string][] = [
  ["newest", "নতুন আগে", "Newest first"],
  ["oldest", "পুরনো আগে", "Oldest first"],
  ["price_asc", "দাম: কম থেকে বেশি", "Price: low to high"],
  ["price_desc", "দাম: বেশি থেকে কম", "Price: high to low"],
  ["title_asc", "নাম: A থেকে Z", "Title: A to Z"],
];

export function parseSort(raw: string | null | undefined): ListingSort {
  return (LISTING_SORTS as readonly string[]).includes(raw ?? "")
    ? (raw as ListingSort)
    : "newest";
}

export function listingOrderBy(sort: ListingSort) {
  switch (sort) {
    case "oldest":
      return [{ createdAt: "asc" as const }, { id: "asc" as const }];
    case "price_asc":
      return [
        { price: "asc" as const },
        { createdAt: "desc" as const },
        { id: "asc" as const },
      ];
    case "price_desc":
      return [
        { price: "desc" as const },
        { createdAt: "desc" as const },
        { id: "asc" as const },
      ];
    case "title_asc":
      return [{ title: "asc" as const }, { id: "asc" as const }];
    default:
      return [{ createdAt: "desc" as const }, { id: "desc" as const }];
  }
}
