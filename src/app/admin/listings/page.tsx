import type { Metadata } from "next";

export const metadata: Metadata = { title: "বিজ্ঞাপন · Listings · Admin · হাতবদল" };

import AdminListings from "./_components/AdminListings";

export default function AdminListingsPage() {
  return <AdminListings />;
}
