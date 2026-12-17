// HatBadal — location display rules.
//
// Cards show "area, upazila (thana)". Detail pages show
// "area, upazila, district". The same rule applies to listing,
// tutor, guardian, profile and proposal surfaces, so a place is
// always recognisable without opening the page, and never
// overflows a card footer.

export interface AreaChainNode {
  nameBn: string;
  nameEn: string;
  slug?: string;
  level?: string;
  parent?: AreaChainNode | null;
}

/** Prisma select for an area node with its upazila and district
 *  ancestors (four levels deep covers a sub-area too). */
export const AREA_CHAIN_SELECT = {
  nameBn: true,
  nameEn: true,
  slug: true,
  level: true,
  parent: {
    select: {
      nameBn: true,
      nameEn: true,
      slug: true,
      level: true,
      parent: {
        select: {
          nameBn: true,
          nameEn: true,
          slug: true,
          level: true,
          parent: {
            select: { nameBn: true, nameEn: true, slug: true, level: true },
          },
        },
      },
    },
  },
} as const;

export interface LocationParts {
  areaBn: string;
  areaEn: string;
  upazilaBn: string | null;
  upazilaEn: string | null;
  districtBn: string | null;
  districtEn: string | null;
}

/** Split an area chain into area / upazila / district names.
 *  Levels are matched by the node's level when present, so a
 *  sub-area still resolves its upazila and district correctly. */
export function locationParts(
  node: AreaChainNode | null | undefined,
): LocationParts | null {
  if (!node) return null;
  const chain: AreaChainNode[] = [];
  let cur: AreaChainNode | null | undefined = node;
  while (cur) {
    chain.push(cur);
    cur = cur.parent;
  }
  const byLevel = (level: string) =>
    chain.find((n) => n.level === level) ?? null;
  const upazila = byLevel("UPAZILA") ?? chain[1] ?? null;
  const district =
    byLevel("DISTRICT") ??
    (upazila ? chain[chain.indexOf(upazila) + 1] : null) ??
    null;
  return {
    areaBn: node.nameBn,
    areaEn: node.nameEn,
    upazilaBn: upazila?.nameBn ?? null,
    upazilaEn: upazila?.nameEn ?? null,
    districtBn: district?.nameBn ?? null,
    districtEn: district?.nameEn ?? null,
  };
}

/** "কাচিঝুলি, ময়মনসিংহ সদর" on cards; with detail=true also the
 *  district: "কাচিঝুলি, ময়মনসিংহ সদর, ময়মনসিংহ". Duplicate names
 *  (upazila and district often share one) are shown once. */
export function formatLocation(
  parts: LocationParts | null | undefined,
  lang: "bn" | "en",
  detail = false,
): string {
  if (!parts) return "";
  const names =
    lang === "bn"
      ? [parts.areaBn, parts.upazilaBn, detail ? parts.districtBn : null]
      : [parts.areaEn, parts.upazilaEn, detail ? parts.districtEn : null];
  const out: string[] = [];
  for (const name of names) {
    if (name && !out.includes(name)) out.push(name);
  }
  return out.join(", ");
}

/** Both languages at once, for bilingual tuple props. */
export function locationPair(
  parts: LocationParts | null | undefined,
  detail = false,
): [string, string] {
  return [formatLocation(parts, "bn", detail), formatLocation(parts, "en", detail)];
}
