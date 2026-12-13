"use client";

import { useLang, useT2, num } from "@/lib/i18n";
import { NEW_BOOK_SECTIONS, type NewBook } from "@/lib/data";
import { Badge, Btn, Icon, Money } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export default function InventoryList({
  books,
  onRestock,
  onMarkOut,
  onRemove,
}: {
  books: NewBook[];
  onRestock: (id: string) => void;
  onMarkOut: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const sectionLabel = (key: string) => {
    const s = NEW_BOOK_SECTIONS.find((v) => v.key === key);
    return s ? x(s.label[0], s.label[1]) : key;
  };

  return (
    <Card className="mt-4">
      <div className="font-semibold mb-3">
        {x("নতুন বইয়ের ইনভেন্টরি", "New book inventory")}
      </div>
      <div className="grid gap-3">
        {books.map((b) => {
          const off =
            b.mrp > 0 && b.mrp > b.price
              ? Math.round((1 - b.price / b.mrp) * 100)
              : 0;
          const tone =
            b.status === "out" ? "bad" : b.status === "low" ? "warn" : "ok";
          const statusLabel =
            b.status === "out"
              ? x("স্টক নেই", "Sold out")
              : b.status === "low"
                ? x("স্টক কম", "Low stock")
                : x("স্টকে আছে", "In stock");
          return (
            <div
              key={b.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-[15px] truncate">
                  {b.t}
                </div>
                <div className="text-[12px] text-muted truncate">
                  {b.a} · {b.publisher} · {sectionLabel(b.section)}
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-serif font-bold">
                  <Money v={b.price} />
                </span>
                {off > 0 && (
                  <>
                    <s className="text-[12px] text-muted">
                      <Money v={b.mrp} />
                    </s>
                    <Badge t="ok">{n(off)}%</Badge>
                  </>
                )}
              </div>
              <div className="text-[13px] text-muted w-20">
                {x("স্টক", "Stock")}: {n(b.stock)}
              </div>
              <Badge t={tone as "ok" | "warn" | "bad"}>{statusLabel}</Badge>
              <div className="flex gap-1.5">
                <Btn size="sm" v="secondary" onClick={() => onRestock(b.id)}>
                  +5
                </Btn>
                <Btn
                  size="sm"
                  v="secondary"
                  st={b.status === "out" ? "disabled" : "default"}
                  onClick={() => onMarkOut(b.id)}
                >
                  {x("স্টক শেষ", "Sold out")}
                </Btn>
                <Btn size="sm" v="danger" onClick={() => onRemove(b.id)}>
                  <Icon n="Trash2" s={16} />
                </Btn>
              </div>
            </div>
          );
        })}
        {books.length === 0 && (
          <div className="text-center py-10 text-muted">
            {x("কোনো নতুন বই যোগ করা হয়নি", "No new books added yet")}
          </div>
        )}
      </div>
    </Card>
  );
}
