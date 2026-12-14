import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "শুরু করুন",
  titleEn: "Get started",
  description:
    "HatBodol · হাতবদল: ময়মনসিংহ ও বাংলাদেশের শিক্ষার্থীদের বই কেনা-বেচার বোর্ড।",
  path: "/onboarding",
  noindex: true,
});

import OnboardingClient from "./_components/OnboardingClient";

export default function OnboardingPage() {
  return <OnboardingClient />;
}
