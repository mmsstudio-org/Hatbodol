import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import LandingClient from "./_components/LandingClient";
import Loading from "./loading";
import { getHomeCopy } from "@/lib/home-copy-server";

// Browser-tab title from the shipped site name. The visible
// homepage and footer copy comes from Site Settings at request
// time (cached, see docs/cache.md); metadata stays static so
// the build never needs the database.
export const metadata: Metadata = {
  title: "হাতবদল · HatBodol — Buy & sell used books in Bangladesh",
  description:
    "HatBodol (হাতবদল) is a no-commission marketplace for students in Bangladesh to buy and sell used books, find tutors and more, face to face. Browse listings or post your book free.",
  keywords: [
    "used books Bangladesh",
    "buy used books Bangladesh",
    "sell used books",
    "second hand books Bangladesh",
    "পুরনো বই",
    "হাতবদল",
    "বই বিক্রি",
    "বই কেনা",
    "student marketplace Bangladesh",
  ],
  alternates: { canonical: "/" },
};

async function HomeWithCopy() {
  // Dynamic hole: the shell prerenders, the copy streams in at
  // request time from the long-lived cache. Without this the
  // build would try to read Site Settings while prerendering
  // and freeze (or fail) on whatever the build machine sees.
  await connection();
  const copy = await getHomeCopy();
  return <LandingClient copy={copy} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<Loading />}>
      <HomeWithCopy />
    </Suspense>
  );
}
