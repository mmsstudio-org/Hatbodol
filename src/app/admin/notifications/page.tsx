import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "নোটিফিকেশন · Notifications · Admin · হাতবদল",
};

import AdminNotifications from "./_components/AdminNotifications";

// Client component behind AdminShell's role gate: no instant
// navigation (same as /admin).
export const instant = false;

export default function AdminNotificationsPage() {
  return <AdminNotifications />;
}
