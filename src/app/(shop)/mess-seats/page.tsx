import type { Metadata } from "next";

export const metadata: Metadata = { title: "মেস সিট · Mess Seats · হাতবদল" };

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
