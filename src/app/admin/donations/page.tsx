import type { Metadata } from "next";

export const metadata: Metadata = { title: "অনুদান · Donations · Admin · হাতবদল" };

import AdminDonations from "./_components/AdminDonations";

export default function AdminDonationsPage() {
  return <AdminDonations />;
}
