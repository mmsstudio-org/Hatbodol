import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "মেস ছাড়ছি",
  titleEn: "Mess Leaving Bundle",
  description:
    "মেস ছাড়ার সময় ময়মনসিংহে আসবাব ও জিনিসপত্র এক প্যাকেজে বিক্রি বা দান করুন।",
  path: "/mess-leaving",
  moduleKeywords: ["mess leaving Mymensingh", "ময়মনসিংহ মেস ছাড়ছি"],
});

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
