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
  titleBn: "হাতবদল — বই, টিউটর আর পড়াশোনার সব দরকার এক জায়গায়",
  titleEn: "HatBodol — Books, tutors and everything for study in one place",
  description:
    "HatBodol (হাতবদল) — বই, টিউটর আর পড়াশোনার সব দরকার এক জায়গায়। বাংলাদেশভিত্তিক ফ্রি কমিউনিটি প্ল্যাটফর্ম, শিক্ষার্থীদের পুরনো বই কেনা-বেচা আর টিউটর খোঁজার জন্য। কমিশন ছাড়া, সরাসরি সাক্ষাতে।",
  path: "/",
  moduleKeywords: [
    "used books Bangladesh",
    "buy used books Bangladesh",
    "sell used books Bangladesh",
    "HSC SSC books Bangladesh",
    "tutor Bangladesh",
    "পুরনো বই বাজার বাংলাদেশ",
    "টিউটর খুঁজুন",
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
