"use client";

import { useEffect, useState } from "react";
import { useT2, useLang, num } from "@/lib/i18n";
import { LISTINGS } from "@/lib/data";
import {
  Badge,
  Book,
  Btn,
  Chip,
  Icon,
  Pagination,
  Status,
} from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

const FILTERS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["active", ["সক্রিয়", "Active"]],
  ["reserved", ["রিজার্ভড", "Reserved"]],
  ["review", ["পর্যালোচনায়", "Review"]],
  ["sold", ["বিক্রি", "Sold"]],
  ["expired", ["মেয়াদ শেষ", "Expired"]],
];

export default function AdminListings() {
  const x = useT2();
  const lang = useLang();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [removed, setRemoved] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const PER_PAGE = 10;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const visible = LISTINGS.filter((l) => {
    if (removed.includes(l.id)) return false;
    if (q && !`${l.t} ${l.a}`.toLowerCase().includes(q.toLowerCase())) return false;
    return filter === "all" ? true : l.status === filter;
  });
  const totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const pageItems = visible.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  const remove = (id: string) => {
    setRemoved((prev) => [...prev, id]);
    setToast(x("বিজ্ঞাপন সরানো হয়েছে", "Listing removed"));
  };

  return (
    <div>
      <AdminTitle
        title={x("বিজ্ঞাপন", "Listings")}
        sub={x("সব বিজ্ঞাপন দেখুন ও অপসারণ করুন", "View and remove any listing")}
        actions={
          <div className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line w-full sm:w-72">
            <Icon n="Search" s={18} c="text-muted" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder={x("বিজ্ঞাপন / বিক্রেতা খুঁজুন", "Search listing / seller")}
              className="flex-1 bg-transparent outline-none min-w-0 text-[14px] placeholder:text-muted"
            />
          </div>
        }
      />

      <div className="flex gap-2 flex-wrap mb-4">
        {FILTERS.map(([k, label]) => (
          <Chip key={k} on={filter === k} onClick={() => { setFilter(k); setPage(1); }}>
            {x(label[0], label[1])}
          </Chip>
        ))}
      </div>

      <div className="grid gap-3">
        {pageItems.map((l) => (
          <Card key={l.id} className="flex gap-3 items-center flex-wrap">
            <div className="w-16 h-12 rounded overflow-hidden shrink-0">
              <Book title="" i={l.i} small />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-[15px] truncate">{l.t}</div>
              <div className="text-[12px] text-muted">
                {l.a} · {x(l.area[0], l.area[1])} · ৳
                {lang === "bn" ? num(l.p, "bn") : l.p}
              </div>
            </div>
            <Status k={l.status} />
            <Btn size="sm" v="danger" onClick={() => remove(l.id)}>
              {x("সরান", "Remove")}
            </Btn>
          </Card>
        ))}
        {pageItems.length === 0 && (
          <Card className="text-center py-10 text-muted">
            {x("কোনো বিজ্ঞাপন পাওয়া যায়নি", "No listings found")}
          </Card>
        )}
      </div>

      <div className="mt-4">
        <Pagination
          page={current}
          totalPages={totalPages}
          total={visible.length}
          perPage={PER_PAGE}
          onChange={setPage}
        />
      </div>

      <div className="mt-4">
        <Badge t="mute" icon="Info">
          {x("অপসারণের কারণ অডিট লগে থাকবে", "Removal reasons are kept in the audit log")}
        </Badge>
      </div>

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}