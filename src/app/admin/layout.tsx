import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";

// The admin area is never for search engines. robots.txt already
// disallows /admin; this noindex is the second lock for any
// crawler that reaches a page anyway, and it overrides the
// index/follow default inherited from the root layout.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
