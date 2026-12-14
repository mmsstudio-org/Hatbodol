import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "সাইট তথ্য · Site Info · Site Settings · Admin · হাতবদল",
};

import AdminSettings from "../_components/AdminSettings";

// Client component behind AdminShell's role gate: no instant
// navigation (same as /admin/settings).
export const instant = false;

export default function AdminSettingsSiteInfoPage() {
  return <AdminSettings page="site-info" />;
}
