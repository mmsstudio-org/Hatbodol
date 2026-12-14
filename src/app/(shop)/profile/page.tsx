import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "আমার প্রোফাইল ও সেটিংস",
  titleEn: "My Profile and Settings",
  description:
    "HatBodol · হাতবদল: ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের বই কেনা-বেচার বোর্ড।",
  path: "/profile",
  noindex: true,
});

import ProfileClient from "./_components/ProfileClient";

export default function ProfilePage() {
  return <ProfileClient />;
}
