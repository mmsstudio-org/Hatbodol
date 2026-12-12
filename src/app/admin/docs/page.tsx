import type { Metadata } from "next";

export const metadata: Metadata = { title: "ডকুমেন্টেশন · Documentation · Admin · হাতবদল" };

import DocsClient from "./_components/DocsClient";

export default function AdminDocsPage() {
  return <DocsClient />;
}
