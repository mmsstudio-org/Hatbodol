import type { Metadata } from "next";

export const metadata: Metadata = { title: "ফ্রি দিচ্ছি · Giveaway · হাতবদল" };

import ModuleGate from "@/components/site/ModuleGate";
import ModuleListClient from "@/app/(shop)/_components/ModuleListClient";

export default function ModuleListPage() {
  return (
    <ModuleGate moduleKey="giveaway">
      <ModuleListClient
        moduleKey="giveaway"
        route="/giveaway"
        title={["ফ্রি দিচ্ছি", "Giveaway"]}
        subtitle={["ফ্রি জিনিস ও বই", "Free items and books"]}
        searchPlaceholder={["ফ্রি জিনিস খুঁজুন", "Search free items"]}
        bannerText={["সবকিছু সম্পূর্ণ ফ্রি। কেউ টাকা চাইলে জানাবেন।", "Everything here is completely free. Report anyone who asks for money."]}
      />
    </ModuleGate>
  );
}
