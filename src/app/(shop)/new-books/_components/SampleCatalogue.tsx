"use client";

import { useLang, useT2, num } from "@/lib/i18n";
import { NEW_BOOKS, NEW_BOOK_SECTIONS } from "@/lib/data";
import { Badge, Money } from "@/components/ui";

export default function SampleCatalogue() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  return (
    <section className="border-y border-line bg-surface">
      <div className="container py-12 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif font-bold text-[24px] md:text-[28px]">
              {x("প্রস্তাবিত বইয়ের নমুনা", "Sample of planned titles")}
            </h2>
            <p className="text-[15px] text-muted mt-1.5">
              {x(
                "এন্ট্রি-লেভেল দাম ও স্টক দেখানো হচ্ছে (নমুনা ডেটা)।",
                "Indicative prices and stock shown (sample data).",
              )}
            </p>
          </div>
          <Badge t="warn" icon="EyeOff">
            {x("এখনো বিক্রি শুরু হয়নি", "Not on sale yet")}
          </Badge>
        </div>

        <div className="mt-6 grid gap-3">
          {NEW_BOOKS.map((b) => {
            const section = NEW_BOOK_SECTIONS.find((s) => s.key === b.section);
            const off = b.mrp > 0 ? Math.round((1 - b.price / b.mrp) * 100) : 0;
            const tone =
              b.status === "out"
                ? "bad"
                : b.status === "low"
                  ? "warn"
                  : "ok";
            const statusLabel =
              b.status === "out"
                ? x("স্টক নেই", "Sold out")
                : b.status === "low"
                  ? x("স্টক কম", "Low stock")
                  : x("স্টকে আছে", "In stock");
            return (
              <div
                key={b.id}
                className="bg-bg border border-line rounded-lg p-4 flex flex-wrap items-center gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[15px] line-clamp-1">
                    {b.t}
                  </div>
                  <div className="text-[13px] text-muted">
                    {b.a} · {b.publisher}
                  </div>
                </div>
                <div className="hidden sm:block">
                  <Badge t="acc" icon={section?.icon || "BookMarked"}>
                    {section ? x(section.label[0], section.label[1]) : b.section}
                  </Badge>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-serif font-bold text-[17px]">
                    <Money v={b.price} />
                  </span>
                  <s className="text-[12px] text-muted">
                    <Money v={b.mrp} />
                  </s>
                  {off > 0 && <Badge t="ok">{n(off)}%</Badge>}
                </div>
                <div className="text-[13px] text-muted w-24">
                  {x("স্টক", "Stock")}: {n(b.stock)}
                </div>
                <Badge t={tone as "ok" | "warn" | "bad"}>{statusLabel}</Badge>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
