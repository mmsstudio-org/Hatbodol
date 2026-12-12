import type { Metadata } from "next";

export const metadata: Metadata = { title: "শর্তাবলি · Terms · হাতবদল" };

import LegalArticle from "@/components/site/LegalArticle";

export default function TermsPage() {
  return <LegalArticle kind="terms" />;
}
