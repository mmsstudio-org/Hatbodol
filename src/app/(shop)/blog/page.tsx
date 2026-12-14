import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "ব্লগ",
  titleEn: "Blog",
  description:
    "পুরনো বই কেনা-বেচার গাইড, পড়াশোনার পরামর্শ ও হাতবদলের খবর, ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের জন্য।",
  path: "/blog",
  moduleKeywords: ["study tips Bangladesh", "বই কেনার গাইড"],
});

import BlogListClient from "./_components/BlogListClient";

export default function BlogPage() {
  return <BlogListClient />;
}
