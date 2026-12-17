// HatBadal — module flags, server-side.
// One source of truth for "is this module on". The Books module is
// the primary feature and is always ON (locked in the seed). Every
// other module is OFF until an admin turns it on, and OFF means off
// everywhere: nav, home, post flow, search and API all ask here
// (or the public /api/modules route, which reads the same table).

import db from "@/lib/db";

export interface ModuleFlagInfo {
  key: string;
  labelBn: string;
  labelEn: string;
  isEnabled: boolean;
  isLocked: boolean;
}

/** Display priority everywhere modules are listed: old books first,
 *  tutors second, then the rest. */
export const MODULE_ORDER: readonly string[] = [
  "books",
  "tutors",
  "new_books",
  "mess_seats",
  "household_items",
  "mess_leaving_bundle",
  "giveaway",
  "book_swap",
];

export function sortByModuleOrder<T extends { key: string }>(rows: T[]): T[] {
  const rank = (k: string) => {
    const i = MODULE_ORDER.indexOf(k);
    return i === -1 ? MODULE_ORDER.length : i;
  };
  return [...rows].sort((a, b) => rank(a.key) - rank(b.key) || a.key.localeCompare(b.key));
}

export async function getModuleFlags(): Promise<ModuleFlagInfo[]> {
  const rows = await db.moduleFlag.findMany({ orderBy: { key: "asc" } });
  return sortByModuleOrder(rows).map(
    (r: {
      key: string;
      labelBn: string;
      labelEn: string;
      isEnabled: boolean;
      isLocked: boolean;
    }) => ({
      key: r.key,
      labelBn: r.labelBn,
      labelEn: r.labelEn,
      isEnabled: r.isEnabled,
      isLocked: r.isLocked,
    }),
  );
}

/** Books is the primary feature and is always on, even if the row is missing. */
export async function isModuleEnabled(key: string): Promise<boolean> {
  if (key === "books") return true;
  const row = await db.moduleFlag.findUnique({
    where: { key },
    select: { isEnabled: true },
  });
  return row?.isEnabled ?? false;
}

// ---------------------------------------------------------------------------
// Phase 4 — future modules. Every module reuses the Listing model
// (see prisma/schema.prisma: Listing.module). This table maps a
// ModuleFlag key to its Listing enum value and its public route.
// Flag OFF means the module is hidden everywhere (nav gating +
// ModuleGate + the listings API all ask isModuleEnabled).
// ---------------------------------------------------------------------------

export interface ModuleMeta {
  /** ModuleFlag key, e.g. "mess_seats". */
  key: string;
  /** Listing.module enum value, e.g. "MESS_SEATS". */
  enumValue: string;
  /** Public list route, e.g. "/mess-seats". */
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

/** Listing modules only. Tutors is a separate profile/guardian
 *  system, not a Listing module, and is deliberately absent. */
export const LISTING_MODULE_KEYS: ReadonlySet<string> = new Set(
  MODULE_META.map((m) => m.key),
);

export function moduleMetaByKey(key: string): ModuleMeta | undefined {
  return MODULE_META.find((m) => m.key === key);
}

export function moduleMetaByEnum(enumValue: string): ModuleMeta | undefined {
  return MODULE_META.find((m) => m.enumValue === enumValue);
}

export function moduleMetaByRoute(route: string): ModuleMeta | undefined {
  return MODULE_META.find((m) => m.route === route);
}

/** Area ids a module is limited to when its scope is
 *  SELECTED_AREAS; null means no area restriction. */
export async function moduleSelectedAreaIds(
  key: string,
): Promise<string[] | null> {
  const row = await db.moduleFlag.findUnique({
    where: { key },
    select: { scope: true, areas: { select: { areaId: true } } },
  });
  if (!row) return null;
  const r = row as { scope: string; areas: { areaId: string }[] };
  if (r.scope !== "SELECTED_AREAS") return null;
  return r.areas.map((a) => a.areaId);
}
