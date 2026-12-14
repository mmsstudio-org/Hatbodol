import type { Metadata } from "next";

export const metadata: Metadata = { title: "ড্যাশবোর্ড · Dashboard · Admin · হাতবদল" };

import AdminDashboard from "./_components/AdminDashboard";

// The dashboard is a client component behind AdminShell's
// client-side role gate, so it cannot take part in instant
// navigation: without this opt-out Next.js reports the segment as
// dropped from instant-navigation validation at runtime.
export const instant = false;

export default function AdminDashboardPage() {
  return <AdminDashboard />;
}
