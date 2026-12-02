import type { Bi } from "@/lib/i18n";

export type Cond = "new" | "good" | "fair";
export type Sort = "newest" | "price-asc" | "price-desc";
export type View = "grid" | "list";

export const COND_LABEL: Record<Cond, Bi> = {
  new: ["নতুনের মতো", "Like new"],
  good: ["ভালো", "Good"],
  fair: ["মোটামুটি", "Fair"],
};

export const numBn = (n: number) =>
  String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
