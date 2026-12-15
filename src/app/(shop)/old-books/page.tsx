import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "পুরনো বই",
  titleEn: "Used Books",
  description:
    "পুরনো বই কিনুন ও বিক্রি করুন সারা বাংলাদেশে। SSC, HSC, ভর্তি ও বিশ্ববিদ্যালয়ের বই, কমিশন ছাড়া।",
  path: "/old-books",
  moduleKeywords: ["used textbooks Bangladesh", "HSC বই বাংলাদেশ", "SSC বই পুরনো"],
});

import { redirect } from "next/navigation";

/** Friendly alias: /old-books points to the used-book marketplace. */
export default function OldBooksAliasPage() {
  redirect("/listings");
}
