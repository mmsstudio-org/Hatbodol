import type { Metadata } from "next";

export const metadata: Metadata = { title: "সেটিংস · Settings · হাতবদল" };

import SettingsClient from "./_components/SettingsClient";

export default function SettingsPage() {
  return <SettingsClient />;
}
