import type { Metadata } from "next";

export const metadata: Metadata = { title: "ব্যবহারকারী · Users · Admin · হাতবদল" };

import AdminUsers from "./_components/AdminUsers";

// This page is a client component behind AdminShell's client-side
// role gate, so it cannot take part in instant navigation: without
// this opt-out Next.js reports the segment as dropped from
// instant-navigation validation at runtime (same as /admin).
export const instant = false;

export default function AdminUsersPage() {
  return <AdminUsers />;
}
