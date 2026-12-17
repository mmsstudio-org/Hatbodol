import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "প্রস্তাব",
  titleEn: "Proposals",
  description:
    "HatBadal · হাতবদল: শিক্ষার্থীদের বই কেনা-বেচার বোর্ড।",
  path: "/proposals",
  noindex: true,
});

import ProposalsClient from "./_components/ProposalsClient";

export default function ProposalsPage() {
  return <ProposalsClient />;
}