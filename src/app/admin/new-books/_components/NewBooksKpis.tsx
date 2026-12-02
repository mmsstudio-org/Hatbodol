"use client";

import { useT2 } from "@/lib/i18n";
import { KPI } from "@/components/ui";

export default function NewBooksKpis({
  titles,
  totalStock,
  lowStock,
  activeSections,
}: {
  titles: number;
  totalStock: number;
  lowStock: number;
  activeSections: number;
}) {
  const x = useT2();

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
      <KPI label={x("বইয়ের শিরোনাম", "Titles")} v={titles} icon="BookPlus" />
      <KPI label={x("মোট স্টক", "Total stock")} v={totalStock} icon="Package" />
      <KPI label={x("স্টক কম / শেষ", "Low / out")} v={lowStock} icon="TriangleAlert" warn />
      <KPI label={x("সক্রিয় সেকশন", "Active sections")} v={activeSections} icon="Layers" />
    </div>
  );
}
