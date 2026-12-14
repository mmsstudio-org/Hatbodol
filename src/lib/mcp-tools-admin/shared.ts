// HatBodol — MCP admin tools: shared user row mapping.

import { effectiveDisplayName } from "@/lib/display-name";
import { iso } from "@/lib/mcp-toolkit";

export interface UserRow {
  id: string;
  name: string | null;
  firstName: string | null;
  image: string | null;
  email: string | null;
  phone: string | null;
  phoneVerifiedAt: Date | null;
  role: string;
  confirmedDeals: number;
  supporter: boolean;
  suspended: boolean;
  suspendedReason: string | null;
  createdAt: Date;
  area: { nameBn: string; nameEn: string; slug: string } | null;
  _count: { listings: number; proposals: number; favorites: number };
}

export const userSelect = {
  id: true,
  name: true,
  firstName: true, displayName: true,
  image: true,
  email: true,
  phone: true,
  phoneVerifiedAt: true,
  role: true,
  confirmedDeals: true,
  supporter: true,
  suspended: true,
  suspendedReason: true,
  createdAt: true,
  area: { select: { nameBn: true, nameEn: true, slug: true } },
  _count: { select: { listings: true, proposals: true, favorites: true } },
};

export function toUser(u: UserRow) {
  return {
    id: u.id,
    name: effectiveDisplayName(u) || "",
    image: u.image,
    email: u.email,
    phone: u.phone,
    phoneVerified: Boolean(u.phoneVerifiedAt),
    role: u.role,
    confirmedDeals: u.confirmedDeals,
    supporter: u.supporter,
    suspended: u.suspended,
    suspendedReason: u.suspendedReason,
    areaSlug: u.area?.slug ?? null,
    areaBn: u.area?.nameBn ?? null,
    areaEn: u.area?.nameEn ?? null,
    listingsCount: u._count.listings,
    proposalsCount: u._count.proposals,
    favoritesCount: u._count.favorites,
    createdAt: iso(u.createdAt),
  };
}
