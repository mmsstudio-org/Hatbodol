"use client";

import { useLang, useT2, num } from "@/lib/i18n";
import { NEW_BOOK_SECTIONS, type NewBook } from "@/lib/data";
import { Icon, Switch } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export default function SectionShelves({
  sections,
  books,
  onToggle,
}: {
  sections: string[];
  books: NewBook[];
  onToggle: (key: string) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  return (
    <Card className="mt-4">
      <div className="font-semibold mb-3">
        {x("শ্রেণিভিত্তিক সেকশন", "Section-wise shelves")}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {NEW_BOOK_SECTIONS.map((s) => {
          const on = sections.includes(s.key);
          const stock = books
            .filter((b) => b.section === s.key)
            .reduce((a, b) => a + b.stock, 0);
          return (
            <div
              key={s.key}
              className="flex items-center gap-3 rounded-lg border border-line p-3"
            >
              <span className="w-10 h-10 rounded-lg bg-surface2 grid place-items-center shrink-0">
                <Icon n={s.icon} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-[14px] truncate">
                  {x(s.label[0], s.label[1])}
                </div>
                <div className="text-[12px] text-muted">
                  {x("স্টক", "Stock")}: {n(stock)}
                </div>
              </div>
              <Switch on={on} onChange={() => onToggle(s.key)} />
            </div>
          );
        })}
      </div>
    </Card>
  );
}
