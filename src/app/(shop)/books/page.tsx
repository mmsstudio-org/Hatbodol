import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "বই",
  titleEn: "Books",
  description:
    "ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের বই কেনা-বেচার বোর্ড। পুরনো বই, নতুন বই ও বই অদলবদল এক জায়গায়।",
  path: "/books",
  moduleKeywords: ["books Mymensingh", "বই কেনা বেচা ময়মনসিংহ"],
});

import { redirect } from "next/navigation";

/** Friendly alias: /books points to the used-book marketplace. */
export default function BooksAliasPage() {
  redirect("/listings");
}
