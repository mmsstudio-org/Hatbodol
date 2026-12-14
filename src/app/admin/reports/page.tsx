import type { Metadata } from "next";

export const metadata: Metadata = { title: "রিপোর্ট · Reports · Admin · হাতবদল" };

import AdminReports from "./_components/AdminReports";

// This page is a client component behind AdminShell's client-side
// role gate, so it cannot take part in instant navigation: without
// this opt-out Next.js reports the segment as dropped from
// instant-navigation validation at runtime (same as /admin).
export const instant = false;

export default function AdminReportsPage() {
  return <AdminReports />;
}
