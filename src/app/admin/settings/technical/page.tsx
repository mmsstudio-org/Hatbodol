import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "টেকনিক্যাল · Technical · Site Settings · Admin · হাতবদল",
};

import AdminSettings from "../_components/AdminSettings";

// Client component behind AdminShell's role gate: no instant
// navigation (same as /admin/settings).
export const instant = false;

export default function AdminSettingsTechnicalPage() {
  return <AdminSettings page="technical" />;
}
