"use client";

import { useLang, useT2, num } from "@/lib/i18n";
import { NEW_BOOKS, NEW_BOOK_SECTIONS } from "@/lib/data";
import { Icon } from "@/components/ui";

export default function PlannedSections({
  sections,
  onToggle,
}: {
  sections: string[];
  onToggle: (key: string) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const stockFor = (key: string) =>
    NEW_BOOKS.filter((b) => b.section === key).reduce((a, b) => a + b.stock, 0);

  return (
    <section className="container py-12 md:py-16">
      <h2 className="font-serif font-bold text-[24px] md:text-[28px]">
        {x("পরিকল্পিত সেকশন", "Planned sections")}
      </h2>
      <p className="text-[15px] text-muted mt-1.5">
        {x(
          "যে সেকশনগুলো নিয়ে আমরা কাজ করছি। আগ্রহ থাকলে বেছে নিয়ে জানান।",
          "The sections we are working on. Select the ones you need.",
        )}
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {NEW_BOOK_SECTIONS.map((s) => {
          const on = sections.includes(s.key);
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => onToggle(s.key)}
              className={`text-left rounded-lg border p-4 flex items-center gap-3 transition-colors cursor-pointer ${
                on
                  ? "border-accent bg-accent-s"
                  : "border-line bg-surface hover:bg-surface2"
              }`}
            >
              <span
                className={`w-11 h-11 rounded-lg grid place-items-center shrink-0 ${
                  on ? "bg-accent text-accent-c" : "bg-accent-s text-accent"
                }`}
              >
                <Icon n={s.icon} s={22} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[15px]">
                  {x(s.label[0], s.label[1])}
                </div>
                <div className="text-[13px] text-muted">
                  {x("পরিকল্পিত স্টক", "Planned stock")}: {n(stockFor(s.key))}
                </div>
              </div>
              <Icon
                n={on ? "CircleCheck" : "Plus"}
                s={18}
                c={on ? "text-accent" : "text-muted"}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
