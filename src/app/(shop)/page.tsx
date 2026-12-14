import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { Suspense } from "react";
import { connection } from "next/server";
import LandingClient from "./_components/LandingClient";
import Loading from "./loading";
import { getHomeCopy } from "@/lib/home-copy-server";

// Browser-tab title from the shipped site name. The visible
// homepage and footer copy comes from Site Settings at request
// time (cached, see docs/cache.md); metadata stays static so
// the build never needs the database.
export const metadata: Metadata = pageMetadata({
  titleBn: "হাতবদল — ময়মনসিংহে পুরনো বই কেনা-বেচা",
  titleEn: "HatBodol — Used Books Mymensingh",
  description:
    "HatBodol (হাতবদল) একটি অলাভজনক (non-profit, volunteer-run) উদ্যোগ — ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের পুরনো বই কেনা-বেচার বোর্ড। কমিশন ছাড়া, সরাসরি সাক্ষাতে।",
  path: "/",
  moduleKeywords: [
    "used books Mymensingh",
    "buy used books Mymensingh",
    "sell used books Mymensingh",
    "HSC SSC books Mymensingh",
    "ময়মনসিংহ পুরনো বই বাজার",
  ],
});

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
