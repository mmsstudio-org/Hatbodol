import type { Metadata } from "next";

export const metadata: Metadata = { title: "ব্লগ · Blog · হাতবদল" };

import BlogListClient from "./_components/BlogListClient";

export default function BlogPage() {
  return <BlogListClient />;
}
