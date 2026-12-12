import type { Metadata } from "next";

export const metadata: Metadata = { title: "বই অদলবদল · Book Swap · হাতবদল" };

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
