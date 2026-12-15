// HatBodol — shape of GET /api/profile, shared by the profile page
// and its settings sections (settings live inside the profile).

export interface NotifyPrefs {
  proposal: boolean;
  reserve: boolean;
  report: boolean;
  email: boolean;
}

export interface ProfileResponse {
  user: {
    id: string;
    name: string | null;
    googleName: string | null;
    displayName: string | null;
    firstName: string | null;
    email: string | null;
    emailVerified: boolean;
    image: string | null;
    phone: string | null;
    phoneVerified: boolean;
    /** Admin toggle: false = save-only, no OTP, posting open. */
    phoneVerificationRequired: boolean;
    role: string;
    supporter: boolean;
    confirmedDeals: number;
    createdAt: string;
    areaBn: string | null;
  upazilaBn: string | null;
  upazilaEn: string | null;
  districtBn: string | null;
  districtEn: string | null;
    areaEn: string | null;
    areaSlug: string | null;
    areaPath: string[];
    nameChangedAt: string | null;
    areaChangedAt: string | null;
    cooldownDays: number;
    nameNextAllowedAt: string | null;
    areaNextAllowedAt: string | null;
    suspended: boolean;
    suspendedReason: string | null;
    suspendedAt: string | null;
  };
  stats: {
    activeListings: number;
    confirmedDeals: number;
    sold: number;
    bought: number;
  };
  notify: NotifyPrefs;
  weeklyPosts: { used: number; limit: number; left: number };
  /** Count only; the list lives on /favorites. */
  favoritesTotal: number;
}
