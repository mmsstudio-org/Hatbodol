import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "লিস্টিং",
  titleEn: "Listings",
  description:
    "পুরনো বই, নোট ও স্টুডেন্ট জিনিসের লিস্টিং। বিষয়, অবস্থা ও দাম দিয়ে খুঁজুন, সরাসরি দেখে কিনুন।",
  path: "/listings",
  moduleKeywords: ["used books listings Bangladesh", "পুরনো বইয়ের তালিকা"],
});

import { Suspense } from "react";
import ListingsClient from "./_components/ListingsClient";
import ListingsSkeleton from "./_components/ListingsSkeleton";

export default function ListingsPage() {
  return (
    <Suspense fallback={<ListingsSkeleton />}>
      <ListingsClient />
    </Suspense>
  );
}
