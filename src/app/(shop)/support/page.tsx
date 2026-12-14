import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "সহায়তা করুন",
  titleEn: "Support",
  description:
    "হাতবদল প্রকল্পকে সহায়তা করুন। ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের জন্য বই কেনা-বেচার বোর্ড চালু রাখতে সহায়তা।",
  path: "/support",
});

import SupportClient from "./_components/SupportClient";

export default function SupportPage() {
  return <SupportClient />;
}
