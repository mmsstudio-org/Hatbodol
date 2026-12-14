import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "প্রিয় তালিকা",
  titleEn: "Favorites",
  description:
    "HatBodol · হাতবদল: ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের বই কেনা-বেচার বোর্ড।",
  path: "/favorites",
  noindex: true,
});

import FavoritesClient from "./_components/FavoritesClient";

export default function FavoritesPage() {
  return <FavoritesClient />;
}
