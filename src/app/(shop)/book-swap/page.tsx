import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "বই অদলবদল",
  titleEn: "Book Swap",
  description:
    "ময়মনসিংহ ও বাংলাদেশে বই অদলবদল: নিজের বই দিয়ে অন্যের বই নিন, টাকা ছাড়া।",
  path: "/book-swap",
  moduleKeywords: ["book swap Bangladesh", "বই অদলবদল ময়মনসিংহ"],
});

import ModuleGate from "@/components/site/ModuleGate";
import ModuleListClient from "@/app/(shop)/_components/ModuleListClient";

export default function ModuleListPage() {
  return (
    <ModuleGate moduleKey="book_swap">
      <ModuleListClient
        moduleKey="book_swap"
        route="/book-swap"
        title={["বই অদলবদল", "Book Swap"]}
        subtitle={["বই দিয়ে বই নিন", "Swap a book for a book"]}
        searchPlaceholder={["বই খুঁজুন", "Search books"]}
        bannerText={["জনসমাগমের জায়গায় দেখা করুন, বই দেখে বিনিময় করুন।", "Meet in public and swap after inspecting the book."]}
      />
    </ModuleGate>
  );
}
