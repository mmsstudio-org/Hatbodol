export type Bi = [string, string];

// Primary desktop links: always shown, no module gating.
// Blog, Support and Safety all live in the nav now (user, 9 Dec
// 2026); Safety also stays in the footer.
export const NAV: { href: string; icon: string; label: Bi }[] = [
  { href: "/", icon: "House", label: ["হোম", "Home"] },
  { href: "/listings", icon: "BookOpen", label: ["বই", "Books"] },
  { href: "/blog", icon: "Newspaper", label: ["ব্লগ", "Blog"] },
  { href: "/support", icon: "HandCoins", label: ["সহায়তা", "Support"] },
  { href: "/safety", icon: "ShieldCheck", label: ["নিরাপত্তা", "Safety"] },
];

// Module entries: shown in the "Modules" dropdown on desktop and in
// the mobile drawer. `module` gates an entry behind its flag; no
// module means always shown (Books). Free Books is the giveaway
// module; the rest appear only when their flag is ON.
export const MODULES: {
  href: string;
  icon: string;
  label: Bi;
  module?: string;
}[] = [
  { href: "/listings", icon: "BookOpen", label: ["বই", "Books"] },
  { href: "/new-books", icon: "BookPlus", label: ["নতুন বই", "New Books"], module: "new_books" },
  { href: "/giveaway", icon: "Gift", label: ["ফ্রি বই", "Free Books"], module: "giveaway" },
  { href: "/mess-seats", icon: "BedDouble", label: ["মেস সিট", "Mess Seats"], module: "mess_seats" },
  { href: "/household", icon: "Armchair", label: ["গৃহস্থালি", "Household"], module: "household_items" },
  { href: "/mess-leaving", icon: "Package", label: ["মেস ছাড়ছি", "Mess Leaving"], module: "mess_leaving_bundle" },
  { href: "/book-swap", icon: "ArrowLeftRight", label: ["বই অদলবদল", "Book Swap"], module: "book_swap" },
  { href: "/tutors", icon: "GraduationCap", label: ["টিউটর", "Tutors"], module: "tutors" },
  { href: "/tutors/wanted", icon: "Users", label: ["টিউটর চাই", "Tutor Wanted"], module: "tutors" },
];

export const ACCOUNT: { href: string; icon: string; label: Bi }[] = [
  { href: "/profile", icon: "User", label: ["প্রোফাইল", "Profile"] },
  { href: "/my-listings", icon: "BookMarked", label: ["আমার বিজ্ঞাপন", "My Listings"] },
  { href: "/proposals", icon: "Handshake", label: ["প্রস্তাব", "Proposals"] },
  { href: "/favorites", icon: "Heart", label: ["প্রিয় তালিকা", "Favorites"] },
  // Settings merged into the profile; /settings redirects here too.
  { href: "/profile#settings", icon: "Settings", label: ["সেটিংস", "Settings"] },
  { href: "/support", icon: "HandCoins", label: ["সহায়তা করুন", "Support"] },
  { href: "/admin", icon: "LayoutDashboard", label: ["প্রশাসন", "Admin"] },
];

// Exactly five items in one row: Home, Books, Post (centre),
// Proposals, Profile. Favorites lives in the drawer/account
// menu, not here; a sixth item wrapped Profile onto a second
// row under the bar.
export const MOBILE_NAV: { href: string; icon: string; label: Bi }[] = [
  { href: "/", icon: "House", label: ["হোম", "Home"] },
  { href: "/listings", icon: "BookOpen", label: ["বই", "Books"] },
  { href: "/post", icon: "Plus", label: ["পোস্ট", "Post"] },
  { href: "/proposals", icon: "Handshake", label: ["প্রস্তাব", "Proposals"] },
  { href: "/profile", icon: "User", label: ["প্রোফাইল", "Profile"] },
];
