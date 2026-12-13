import type { Metadata } from "next";

export const metadata: Metadata = { title: "আমার প্রোফাইল ও সেটিংস · My Profile and Settings · হাতবদল" };

import ProfileClient from "./_components/ProfileClient";

export default function ProfilePage() {
  return <ProfileClient />;
}
