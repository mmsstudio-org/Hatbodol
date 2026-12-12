import type { Metadata } from "next";

export const metadata: Metadata = { title: "সাইট সেটিংস · Site Settings · Admin · হাতবদল" };

import AdminSettings from "./_components/AdminSettings";

export default function AdminSettingsPage() {
  return <AdminSettings />;
}
