import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "মেস সিট",
  titleEn: "Mess Seats",
  description:
    "ময়মনসিংহে মেস সিট ও বোর্ডিংয়ের খালি সিট খুঁজুন বা জানান। ছাত্র-ছাত্রীদের জন্য, এলাকা অনুযায়ী।",
  path: "/mess-seats",
  moduleKeywords: ["mess seat Mymensingh", "ময়মনসিংহ মেস সিট", "BAU mess Mymensingh", "বোর্ডিং ময়মনসিংহ"],
});

import ModuleGate from "@/components/site/ModuleGate";
import ModuleListClient from "@/app/(shop)/_components/ModuleListClient";

export default function ModuleListPage() {
  return (
    <ModuleGate moduleKey="mess_seats">
      <ModuleListClient
        moduleKey="mess_seats"
        route="/mess-seats"
        title={["মেস সিট", "Mess Seats"]}
        subtitle={["মেসের সিট খুঁজুন", "Find a mess seat"]}
        searchPlaceholder={["সিট, ভাড়া খুঁজুন", "Search seats and rent"]}
        bannerText={["জনসমাগমের জায়গায় দেখা করুন, মেস দেখে নগদে দিন। আগাম কোনো টাকা দেবেন না।", "Meet in public and pay cash after seeing the mess. Never pay in advance."]}
      />
    </ModuleGate>
  );
}
