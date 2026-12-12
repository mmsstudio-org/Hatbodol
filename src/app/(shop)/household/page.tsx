import type { Metadata } from "next";

export const metadata: Metadata = { title: "গৃহস্থালি জিনিস · Household Items · হাতবদল" };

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
