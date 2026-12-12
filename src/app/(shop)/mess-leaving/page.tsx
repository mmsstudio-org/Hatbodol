import type { Metadata } from "next";

export const metadata: Metadata = { title: "মেস ছাড়ছি · Mess Leaving · হাতবদল" };

import ModuleGate from "@/components/site/ModuleGate";
import ModuleListClient from "@/app/(shop)/_components/ModuleListClient";

export default function ModuleListPage() {
  return (
    <ModuleGate moduleKey="mess_leaving_bundle">
      <ModuleListClient
        moduleKey="mess_leaving_bundle"
        route="/mess-leaving"
        title={["মেস ছাড়ছি", "Mess Leaving Bundle"]}
        subtitle={["এক দামে পুরো বান্ডেল", "Whole bundle, one price"]}
        searchPlaceholder={["বান্ডেল খুঁজুন", "Search bundles"]}
        bannerText={["জনসমাগমের জায়গায় দেখা করুন, জিনিস দেখে নগদে দিন।", "Meet in public and pay cash after inspecting the items."]}
      />
    </ModuleGate>
  );
}
