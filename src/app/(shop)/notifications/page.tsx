import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "বিজ্ঞপ্তি",
  titleEn: "Notifications",
  description:
    "HatBodol · হাতবদল: ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের বই কেনা-বেচার বোর্ড।",
  path: "/notifications",
  noindex: true,
});

import NotificationsClient from "./_components/NotificationsClient";

export default function NotificationsPage() {
  return <NotificationsClient />;
}
