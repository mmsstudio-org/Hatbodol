import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "গ্যালারি",
  titleEn: "Gallery",
  description:
    "হাতবদলের ছবি ও টিউটোরিয়াল ভিডিও, ময়মনসিংহ থেকে বাংলাদেশ।",
  path: "/gallery",
});

import GalleryClient from "./_components/GalleryClient";

export default function GalleryPage() {
  return <GalleryClient />;
}
