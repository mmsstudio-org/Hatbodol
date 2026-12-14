import type { Bi } from "@/lib/i18n";

export type St = "default" | "hover" | "focus" | "disabled" | "error";

export interface L {
  id: string;
  t: string;
  a: string;
  cat: Bi;
  c: "new" | "good" | "fair";
  p: number;
  o?: number;
  area: Bi;
  ago: Bi;
  i: number;
  /** Uploaded cover photo URL. When absent, the generated cover wins. */
  coverUrl?: string | null;
  /** URL slug, for pretty detail links. Falls back to id. */
  slug?: string;
  /** Analytics-safe taxonomy fields. */
  categoryKey?: string;
  areaSlug?: string;
  module?: string;
  /** Signed-in viewer favourited this listing. */
  fav?: boolean;
  status: "active" | "reserved" | "sold" | "expired" | "review";
}

export interface Listing extends L {
  desc: Bi;
  edition: Bi;
  sellerName: Bi;
  sellerDeals: number;
  sellerPhoneVerified: boolean;
}
