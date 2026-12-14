// Admin sidebar/search entries with the permission each section
// needs. Shared by AdminShell and AdminSearch so visibility rules
// can never drift apart.

import type { PermissionKey } from "@/lib/permissions";

export const ADMIN_NAV: {
  href: string;
  icon: string;
  label: [string, string];
  badge?: number;
  superOnly?: boolean;
  permission?: PermissionKey | PermissionKey[];
}[] = [
  { href: "/admin", icon: "LayoutDashboard", label: ["ড্যাশবোর্ড", "Dashboard"], permission: "admin.dashboard" },
  { href: "/admin/review", icon: "ClipboardCheck", label: ["পর্যালোচনা", "Review"], permission: "admin.review" },
  { href: "/admin/reports", icon: "Flag", label: ["রিপোর্ট", "Reports"], permission: "admin.reports" },
  { href: "/admin/users", icon: "Users", label: ["ব্যবহারকারী", "Users"], permission: "admin.users" },
  { href: "/admin/listings", icon: "BookOpen", label: ["বিজ্ঞাপন", "Listings"], permission: "admin.listings" },
  { href: "/admin/blog", icon: "Newspaper", label: ["ব্লগ", "Blog"], permission: "admin.blog" },
  { href: "/admin/gallery", icon: "Images", label: ["গ্যালারি", "Gallery"], permission: "admin.gallery" },
  { href: "/admin/new-books", icon: "BookPlus", label: ["নতুন বই", "New Books"], permission: "admin.new_books" },
  { href: "/admin/tutors", icon: "GraduationCap", label: ["টিউটর", "Tutors"], permission: "admin.tutors" },
  { href: "/admin/donations", icon: "HandCoins", label: ["অনুদান", "Donations"], permission: "admin.donations" },
  { href: "/admin/limits", icon: "SlidersHorizontal", label: ["সীমা", "Limits"], permission: "admin.limits" },
  { href: "/admin/modules", icon: "ToggleRight", label: ["মডিউল", "Modules"], permission: "admin.modules" },
  { href: "/admin/areas", icon: "MapPinned", label: ["এলাকা", "Areas"], permission: "admin.areas" },
  { href: "/admin/roles", icon: "ShieldCheck", label: ["রোল", "Roles"], superOnly: true },
  { href: "/admin/mcp-keys", icon: "KeyRound", label: ["MCP Keys", "MCP Keys"], superOnly: true },
  {
    href: "/admin/settings",
    icon: "Settings",
    label: ["সাইট সেটিংস", "Site Settings"],
    permission: ["site_settings.basic", "site_settings.technical"],
  },
  { href: "/admin/notifications", icon: "BellRing", label: ["নোটিফিকেশন", "Notifications"], permission: "admin.notifications" },
  { href: "/admin/audit", icon: "ScrollText", label: ["অডিট লগ", "Audit Log"], permission: "admin.audit" },
  { href: "/admin/docs", icon: "FileText", label: ["ডকুমেন্টেশন", "Docs"], permission: "documentation.view" },
];
