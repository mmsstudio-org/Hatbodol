// HatBadal — role management shared types and permission groups.
// Split out of RolesClient.tsx; behaviour unchanged.

export interface RoleRow {
  id: string;
  key: string;
  labelBn: string;
  labelEn: string;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
}

export interface PermissionInfo {
  key: string;
  labelBn: string;
  labelEn: string;
}

export interface AssignedUser {
  id: string;
  name: string;
  email: string | null;
  role: string;
  assignedAt: string;
}

export interface SearchUser {
  id: string;
  name: string;
  email: string | null;
  role: string;
}

export const PER_PAGE = 10;

export const GROUPS: { id: string; title: [string, string]; match: (k: string) => boolean }[] = [
  {
    id: "admin",
    title: ["অ্যাডমিন সেকশন", "Admin sections"],
    match: (k) => k.startsWith("admin."),
  },
  {
    id: "docs",
    title: ["ডকুমেন্টেশন", "Documentation"],
    match: (k) => k.startsWith("documentation."),
  },
  {
    id: "settings",
    title: ["সাইট সেটিংস", "Site Settings"],
    match: (k) => k.startsWith("site_settings."),
  },
];
