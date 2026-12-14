import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "গৃহস্থালি জিনিস",
  titleEn: "Household Items",
  description:
    "ময়মনসিংহে ছাত্রদের গৃহস্থালি জিনিস, আসবাব ও প্রয়োজনীয় সামগ্রী কেনা-বেচা বা বিনামূল্যে দেওয়া।",
  path: "/household",
  moduleKeywords: ["household items Mymensingh", "ময়মনসিংহ গৃহস্থালি জিনিস"],
});

import ModuleGate from "@/components/site/ModuleGate";
import ModuleListClient from "@/app/(shop)/_components/ModuleListClient";

export default function ModuleListPage() {
  return (
    <ModuleGate moduleKey="household_items">
      <ModuleListClient
        moduleKey="household_items"
        route="/household"
        title={["গৃহস্থালি জিনিস", "Household Items"]}
        subtitle={["বাসার জিনিসপত্র", "Household things"]}
        searchPlaceholder={["জিনিস খুঁজুন", "Search items"]}
        bannerText={["জনসমাগমের জায়গায় দেখা করুন, জিনিস দেখে নগদে দিন।", "Meet in public and pay cash after inspecting the item."]}
      />
    </ModuleGate>
  );
}
