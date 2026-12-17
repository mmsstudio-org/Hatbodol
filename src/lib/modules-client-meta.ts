// HatBadal — module metadata safe for client components.
// Mirrors MODULE_META in src/lib/modules.ts (server-side, imports
// the database). Client pages need only the flag key, the Listing
// enum value and the public route.

export interface ModuleMeta {
  key: string;
  enumValue: string;
  route: string;
  labelBn: string;
  labelEn: string;
}

export const MODULE_META: ModuleMeta[] = [
  { key: "books", enumValue: "BOOKS", route: "/listings", labelBn: "পুরনো বই", labelEn: "Used Books" },
  { key: "new_books", enumValue: "NEW_BOOKS", route: "/new-books", labelBn: "নতুন বই", labelEn: "New Books" },
  { key: "mess_seats", enumValue: "MESS_SEATS", route: "/mess-seats", labelBn: "মেস সিট", labelEn: "Mess Seats" },
  { key: "household_items", enumValue: "HOUSEHOLD_ITEMS", route: "/household", labelBn: "গৃহস্থালি জিনিস", labelEn: "Household Items" },
  { key: "mess_leaving_bundle", enumValue: "MESS_LEAVING", route: "/mess-leaving", labelBn: "মেস ছাড়ছি", labelEn: "Mess Leaving Bundle" },
  { key: "giveaway", enumValue: "GIVEAWAY", route: "/giveaway", labelBn: "ফ্রি দিচ্ছি", labelEn: "Giveaway" },
  { key: "book_swap", enumValue: "BOOK_SWAP", route: "/book-swap", labelBn: "বই অদলবদল", labelEn: "Book Swap" },
];

/** Listing modules only. Tutors has its own profile/guardian flow
 *  and must never appear in listing module selectors. */
export const LISTING_MODULE_KEYS: ReadonlySet<string> = new Set(
  MODULE_META.map((m) => m.key),
);

export function moduleMetaByKey(key: string): ModuleMeta | undefined {
  return MODULE_META.find((m) => m.key === key);
}

export function moduleMetaByEnum(enumValue: string): ModuleMeta | undefined {
  return MODULE_META.find((m) => m.enumValue === enumValue);
}
