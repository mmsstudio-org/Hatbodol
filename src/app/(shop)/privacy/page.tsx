import type { Metadata } from "next";

export const metadata: Metadata = { title: "গোপনীয়তা নীতি · Privacy Policy · হাতবদল" };

import LegalArticle from "@/components/site/LegalArticle";

export default function PrivacyPage() {
  return <LegalArticle kind="privacy" />;
}
