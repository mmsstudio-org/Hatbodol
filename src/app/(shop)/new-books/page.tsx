import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "নতুন বই",
  titleEn: "New Books",
  description:
    "সারাদেশে নতুন বই ও নতুন অবস্থার বইয়ের বিজ্ঞাপন। শিক্ষার্থীদের জন্য কম দামে বই খুঁজুন।",
  path: "/new-books",
  moduleKeywords: ["new books Bangladesh", "নতুন বই বাংলাদেশ"],
});

import ModuleGate from "@/components/site/ModuleGate";
import NewBooksClient from "./_components/NewBooksClient";

export default function NewBooksPage() {
  return (
    <ModuleGate moduleKey="new_books">
      <NewBooksClient />
    </ModuleGate>
  );
}
