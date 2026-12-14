import type { Metadata } from "next";

export const metadata: Metadata = { title: "সাইট সেটিংস · Site Settings · Admin · হাতবদল" };

import SettingsRedirect from "./_components/SettingsRedirect";

// /admin/settings now redirects to Site Info (or Technical for a
// technical-only grant), mapping old #settings-<id> anchors to
// the page that card lives on. Client component behind
// AdminShell's role gate, so no instant navigation (same as
// /admin).
export const instant = false;

export default function AdminSettingsPage() {
  return <SettingsRedirect />;
}
