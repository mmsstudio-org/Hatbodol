import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "আমার বিজ্ঞাপন",
  titleEn: "My Listings",
  description:
    "HatBodol · হাতবদল: ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের বই কেনা-বেচার বোর্ড।",
  path: "/my-listings",
  noindex: true,
});

import MyListingsClient from "./_components/MyListingsClient";

export default function MyListingsPage() {
  return <MyListingsClient />;
}