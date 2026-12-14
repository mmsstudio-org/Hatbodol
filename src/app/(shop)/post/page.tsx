import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "পোস্ট করুন",
  titleEn: "Post",
  description:
    "HatBodol · হাতবদল: ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের বই কেনা-বেচার বোর্ড।",
  path: "/post",
  noindex: true,
});

import PostFlow from "./_components/PostFlow";

export default function PostPage() {
  return <PostFlow />;
}