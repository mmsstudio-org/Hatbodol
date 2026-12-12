import type { Metadata } from "next";

export const metadata: Metadata = { title: "আমার বিজ্ঞাপন · My Listings · হাতবদল" };

import MyListingsClient from "./_components/MyListingsClient";

export default function MyListingsPage() {
  return <MyListingsClient />;
}