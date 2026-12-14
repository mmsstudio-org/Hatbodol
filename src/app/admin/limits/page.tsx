import type { Metadata } from "next";

export const metadata: Metadata = { title: "সীমা · Limits · Admin · হাতবদল" };

import AdminLimits from "./_components/AdminLimits";

// This page is a client component behind AdminShell's client-side
// role gate, so it cannot take part in instant navigation: without
// this opt-out Next.js reports the segment as dropped from
// instant-navigation validation at runtime (same as /admin).
export const instant = false;

export default function AdminLimitsPage() {
  return <AdminLimits />;
}
