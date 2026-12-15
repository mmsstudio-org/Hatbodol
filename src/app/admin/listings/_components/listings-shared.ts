// HatBodol — admin listings shared row type and filters.

export interface AdminListingRow {
  id: string;
  slug: string;
  title: string;
  author: string;
  price: number;
  status: string;
  createdAt: string;
  categoryBn: string;
  categoryEn: string;
  areaBn: string;
  areaEn: string;
  upazilaBn: string | null;
  upazilaEn: string | null;
  districtBn: string | null;
  districtEn: string | null;
  sellerId: string;
  sellerName: string;
  coverUrl: string | null;
  proposalsCount: number;
  reportsCount: number;
  soldMarkedByBuyer?: boolean;
  soldRevertDeadline?: string | null;
  soldRevertExpired?: boolean;
  module: string;
}

export const FILTERS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["active", ["সক্রিয়", "Active"]],
  ["review", ["পর্যালোচনায়", "Review"]],
  ["reserved", ["রিজার্ভড", "Reserved"]],
  ["sold", ["বিক্রি", "Sold"]],
  ["assumed_sold", ["বিক্রি ধরা", "Assumed sold"]],
  ["expired", ["মেয়াদ শেষ", "Expired"]],
  ["hidden", ["লুকানো", "Hidden"]],
  ["rejected", ["প্রত্যাখ্যাত", "Rejected"]],
];

export const MODULE_FILTERS: [string, [string, string]][] = [
  ["all", ["সব মডিউল", "All modules"]],
  ["books", ["বই", "Books"]],
  ["new_books", ["নতুন বই", "New books"]],
  ["mess_seats", ["মেস সিট", "Mess seats"]],
  ["household_items", ["গৃহস্থালি", "Household"]],
  ["mess_leaving", ["মেস ছাড়ছি", "Mess leaving"]],
  ["giveaway", ["ফ্রি বই", "Free books"]],
  ["book_swap", ["বই অদলবদল", "Book swap"]],
];

export const PER_PAGE = 10;
