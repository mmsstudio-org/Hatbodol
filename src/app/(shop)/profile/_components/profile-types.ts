// HatBodol — shape of GET /api/profile, shared by the profile page
// and its settings sections (settings live inside the profile).

import type { ApiListingCard } from "@/lib/shop";

export interface NotifyPrefs {
  proposal: boolean;
  reserve: boolean;
  report: boolean;
}

export interface ProfileResponse {
  user: {
    id: string;
    name: string | null;
    firstName: string | null;
    email: string | null;
    emailVerified: boolean;
    image: string | null;
    phone: string | null;
    phoneVerified: boolean;
    role: string;
    supporter: boolean;
    confirmedDeals: number;
    createdAt: string;
    areaBn: string | null;
    areaEn: string | null;
    areaSlug: string | null;
    areaPath: string[];
  };
  stats: {
    activeListings: number;
    confirmedDeals: number;
    sold: number;
    bought: number;
  };
  notify: NotifyPrefs;
  weeklyPosts: { used: number; limit: number; left: number };
  favorites: ApiListingCard[];
  favoritesTotal: number;
}
