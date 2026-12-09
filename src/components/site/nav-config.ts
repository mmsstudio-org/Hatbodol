export type Bi = [string, string];

// `module` gates a nav entry behind a module flag. No module means
// the entry is always shown (Home, Books, Safety, Support).
export const NAV: { href: string; icon: string; label: Bi; module?: string }[] = [
  { href: "/", icon: "House", label: ["হোম", "Home"] },
  { href: "/listings", icon: "BookOpen", label: ["বই", "Books"] },
  { href: "/blog", icon: "Newspaper", label: ["ব্লগ", "Blog"] },
  { href: "/new-books", icon: "BookPlus", label: ["নতুন বই", "New Books"], module: "new_books" },
  { href: "/mess-seats", icon: "BedDouble", label: ["মেস সিট", "Mess Seats"], module: "mess_seats" },
  { href: "/household", icon: "Armchair", label: ["গৃহস্থালি", "Household"], module: "household_items" },
  { href: "/mess-leaving", icon: "Package", label: ["মেস ছাড়ছি", "Mess Leaving"], module: "mess_leaving_bundle" },
  { href: "/giveaway", icon: "Gift", label: ["ফ্রি দিচ্ছি", "Giveaway"], module: "giveaway" },
  { href: "/book-swap", icon: "ArrowLeftRight", label: ["বই অদলবদল", "Book Swap"], module: "book_swap" },
  { href: "/safety", icon: "ShieldCheck", label: ["নিরাপত্তা", "Safety"] },
  { href: "/support", icon: "HandCoins", label: ["সহায়তা", "Support"] },
];

export const ACCOUNT: { href: string; icon: string; label: Bi }[] = [
  { href: "/profile", icon: "User", label: ["প্রোফাইল", "Profile"] },
  { href: "/my-listings", icon: "BookMarked", label: ["আমার বিজ্ঞাপন", "My Listings"] },
  { href: "/proposals", icon: "Handshake", label: ["প্রস্তাব", "Proposals"] },
  { href: "/settings", icon: "Settings", label: ["সেটিংস", "Settings"] },
  { href: "/safety", icon: "ShieldCheck", label: ["নিরাপত্তা", "Safety"] },
  { href: "/support", icon: "HandCoins", label: ["সহায়তা করুন", "Support"] },
  { href: "/admin", icon: "LayoutDashboard", label: ["প্রশাসন", "Admin"] },
];

export const MOBILE_NAV: { href: string; icon: string; label: Bi }[] = [
  { href: "/", icon: "House", label: ["হোম", "Home"] },
  { href: "/listings", icon: "BookOpen", label: ["বই", "Books"] },
  { href: "/post", icon: "Plus", label: ["পোস্ট", "Post"] },
  { href: "/proposals", icon: "Handshake", label: ["প্রস্তাব", "Proposals"] },
  { href: "/profile", icon: "User", label: ["প্রোফাইল", "Profile"] },
];
