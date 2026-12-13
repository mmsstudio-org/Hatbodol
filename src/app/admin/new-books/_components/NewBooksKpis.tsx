"use client";

import { useT2 } from "@/lib/i18n";
import { AdminStat } from "@/app/admin/_components/AdminUI";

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
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 items-start">
      <AdminStat label={x("বইয়ের শিরোনাম", "Titles")} value={titles} icon="BookPlus" />
      <AdminStat label={x("মোট স্টক", "Total stock")} value={totalStock} icon="Package" />
      <AdminStat label={x("স্টক কম / শেষ", "Low / out")} value={lowStock} icon="TriangleAlert" warn={lowStock > 0} />
      <AdminStat label={x("সক্রিয় সেকশন", "Active sections")} value={activeSections} icon="Layers" />
    </div>
  );
}
