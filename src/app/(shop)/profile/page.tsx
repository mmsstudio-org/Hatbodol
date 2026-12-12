import type { Metadata } from "next";

export const metadata: Metadata = { title: "আমার প্রোফাইল · My Profile · হাতবদল" };

import ProfileClient from "./_components/ProfileClient";

export default function ProfilePage() {
  return <ProfileClient />;
}
