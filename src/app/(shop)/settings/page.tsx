// HatBadal — settings merged into the profile (13 Dec 2026).
// The old /settings route redirects to the settings section of the
// profile page so existing links keep working.

import { redirect } from "next/navigation";

export default function SettingsPage() {
  redirect("/profile#settings");
}
