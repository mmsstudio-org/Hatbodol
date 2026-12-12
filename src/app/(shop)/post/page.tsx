import type { Metadata } from "next";

export const metadata: Metadata = { title: "পোস্ট করুন · Post · হাতবদল" };

import PostFlow from "./_components/PostFlow";

export default function PostPage() {
  return <PostFlow />;
}