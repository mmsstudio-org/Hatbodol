import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import ModuleGate from "@/components/site/ModuleGate";
import WantedClient from "./_components/WantedClient";

export const metadata: Metadata = pageMetadata({
  titleBn: "টিউটর চাওয়া পোস্ট",
  titleEn: "Tutor-Wanted Posts",
  description:
    "ময়মনসিংহে অভিভাবকদের টিউটর চাওয়া পোস্ট। বিষয় ও এলাকা অনুযায়ী টিউটরের চাহিদা দেখুন।",
  path: "/tutors/wanted",
  moduleKeywords: ["tutor wanted Mymensingh", "টিউটর চাই ময়মনসিংহ"],
});

export default function WantedPage() {
  return (
    <ModuleGate moduleKey="tutors">
      <WantedClient />
    </ModuleGate>
  );
}
