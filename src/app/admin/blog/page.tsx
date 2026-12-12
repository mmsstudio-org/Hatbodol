import type { Metadata } from "next";

export const metadata: Metadata = { title: "ব্লগ · Blog · Admin · হাতবদল" };

import AdminBlog from "./_components/AdminBlog";

export default function AdminBlogPage() {
  return <AdminBlog />;
}
