"use client";

import { useEffect, useState } from "react";
import { useLang, useT2, num } from "@/lib/i18n";
import {
  NEW_BOOK_SECTIONS,
  NEW_BOOKS,
  type NewBook,
} from "@/lib/data";
import {
  Badge,
  Banner,
  Btn,
  Icon,
  KPI,
  NativeSelect,
  Switch,
} from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

const statusOf = (stock: number): NewBook["status"] =>
  stock <= 0 ? "out" : stock <= 8 ? "low" : "in-stock";

export default function AdminNewBooks() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const [enabled, setEnabled] = useState(false);
  const [sections, setSections] = useState<string[]>(
    NEW_BOOK_SECTIONS.map((s) => s.key),
  );
  const [books, setBooks] = useState<NewBook[]>(NEW_BOOKS);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    t: "",
    a: "",
    publisher: "",
    section: NEW_BOOK_SECTIONS[0].key,
    mrp: "",
    price: "",
    stock: "",
  });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const sectionLabel = (key: string) => {
    const s = NEW_BOOK_SECTIONS.find((v) => v.key === key);
    return s ? x(s.label[0], s.label[1]) : key;
  };

  const toggleSection = (key: string) =>
    setSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  const totalStock = books.reduce((a, b) => a + b.stock, 0);
  const lowStock = books.filter((b) => b.status !== "in-stock").length;

  const addBook = () => {
    if (!form.t.trim()) {
      setToast(x("বইয়ের নাম দিন", "Enter a book title"));
      return;
    }
    const price = Number(form.price) || Number(form.mrp) || 0;
    const stock = Number(form.stock) || 0;
    setBooks((prev) => [
      {
        id: `nb-custom-${Date.now()}`,
        t: form.t.trim(),
        a: form.a.trim() || "—",
        publisher: form.publisher.trim() || "—",
        section: form.section,
        price,
        mrp: Number(form.mrp) || price,
        stock,
        i: prev.length % 5,
        status: statusOf(stock),
      },
      ...prev,
    ]);
    setForm({
      t: "",
      a: "",
      publisher: "",
      section: form.section,
      mrp: "",
      price: "",
      stock: "",
    });
    setToast(x("নতুন বই যোগ হয়েছে", "New book added"));
  };

  const restock = (id: string) => {
    setBooks((prev) =>
      prev.map((b) =>
        b.id === id
          ? { ...b, stock: b.stock + 5, status: statusOf(b.stock + 5) }
          : b,
      ),
    );
    setToast(x("স্টক বাড়ানো হয়েছে", "Stock increased"));
  };

  const markOut = (id: string) => {
    setBooks((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, stock: 0, status: "out" } : b,
      ),
    );
    setToast(x("স্টক শেষ হিসেবে চিহ্নিত", "Marked as sold out"));
  };

  const remove = (id: string) => {
    setBooks((prev) => prev.filter((b) => b.id !== id));
    setToast(x("বই সরানো হয়েছে", "Book removed"));
  };

  return (
    <div>
      <AdminTitle
        title={x("নতুন বই", "New Books")}
        sub={x(
          "ভবিষ্যতে নতুন বই বিক্রির জন্য ইনভেন্টরি ও সেকশন প্রস্তুত করুন",
          "Prepare inventory and sections for future brand-new book sales",
        )}
        actions={
          <>
            <Badge t="warn" icon="EyeOff">
              {x("এখনো লাইভ নয়", "Not live yet")}
            </Badge>
            <div className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line">
              <span className="text-[13px] font-medium">
                {x("মডিউল চালু", "Module enabled")}
              </span>
              <Switch on={enabled} onChange={setEnabled} />
            </div>
          </>
        }
      />

      <Banner
        t="info"
        icon="Info"
        title={x("এটি একটি প্রস্তুতিমূলক মডিউল", "This is a preparatory module")}
      >
        {x(
          "এখনো ব্যবহারকারীদের কাছে নতুন বই দেখানো হচ্ছে না। মডিউল চালু করলে ও সেকশন ঠিক করলে ভবিষ্যতে স্টোরফ্রন্টে “নতুন বই” সেকশন দেখা যাবে।",
          "New books are not shown to users yet. Once you enable the module and set sections, a “New Books” section will appear on the storefront in future.",
        )}
      </Banner>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        <KPI label={x("বইয়ের শিরোনাম", "Titles")} v={books.length} icon="BookPlus" />
        <KPI label={x("মোট স্টক", "Total stock")} v={totalStock} icon="Package" />
        <KPI label={x("স্টক কম / শেষ", "Low / out")} v={lowStock} icon="TriangleAlert" warn />
        <KPI label={x("সক্রিয় সেকশন", "Active sections")} v={sections.length} icon="Layers" />
      </div>

      {/* Sections */}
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
                <Switch on={on} onChange={() => toggleSection(s.key)} />
              </div>
            );
          })}
        </div>
      </Card>

      {/* Add new book */}
      <Card className="mt-4">
        <div className="font-semibold mb-3 flex items-center gap-2">
          <Icon n="Plus" s={18} c="text-accent" />
          {x("নতুন বই যোগ করুন", "Add a new book")}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-1">
            <span className="text-[13px] font-medium">
              {x("বইয়ের নাম", "Title")}
            </span>
            <input
              value={form.t}
              onChange={(e) => setForm((f) => ({ ...f, t: e.target.value }))}
              placeholder={x("যেমন: HSC পদার্থবিজ্ঞান ১ম পত্র", "e.g. HSC Physics 1st Paper")}
              className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-[13px] font-medium">
              {x("লেখক", "Author")}
            </span>
            <input
              value={form.a}
              onChange={(e) => setForm((f) => ({ ...f, a: e.target.value }))}
              className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-[13px] font-medium">
              {x("প্রকাশনী", "Publisher")}
            </span>
            <input
              value={form.publisher}
              onChange={(e) =>
                setForm((f) => ({ ...f, publisher: e.target.value }))
              }
              className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-[13px] font-medium">
              {x("সেকশন", "Section")}
            </span>
            <NativeSelect
              value={form.section}
              onChange={(v) => setForm((f) => ({ ...f, section: v }))}
              options={NEW_BOOK_SECTIONS.map((s) => ({
                value: s.key,
                label: x(s.label[0], s.label[1]),
              }))}
            />
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="grid gap-1">
              <span className="text-[13px] font-medium">
                {x("মূল দাম", "MRP")}
              </span>
              <input
                value={form.mrp}
                inputMode="numeric"
                onChange={(e) => setForm((f) => ({ ...f, mrp: e.target.value }))}
                placeholder="৳"
                className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[13px] font-medium">
                {x("বিক্রয় দাম", "Price")}
              </span>
              <input
                value={form.price}
                inputMode="numeric"
                onChange={(e) =>
                  setForm((f) => ({ ...f, price: e.target.value }))
                }
                placeholder="৳"
                className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[13px] font-medium">
                {x("স্টক", "Stock")}
              </span>
              <input
                value={form.stock}
                inputMode="numeric"
                onChange={(e) =>
                  setForm((f) => ({ ...f, stock: e.target.value }))
                }
                className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
            </label>
          </div>
        </div>
        <div className="mt-3">
          <Btn icon="Plus" onClick={addBook}>
            {x("বই যোগ করুন", "Add book")}
          </Btn>
        </div>
      </Card>

      {/* Inventory */}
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
                    ৳{n(b.price)}
                  </span>
                  {off > 0 && (
                    <>
                      <s className="text-[12px] text-muted">
                        ৳{n(b.mrp)}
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
                  <Btn size="sm" v="secondary" onClick={() => restock(b.id)}>
                    +5
                  </Btn>
                  <Btn
                    size="sm"
                    v="secondary"
                    st={b.status === "out" ? "disabled" : "default"}
                    onClick={() => markOut(b.id)}
                  >
                    {x("স্টক শেষ", "Sold out")}
                  </Btn>
                  <Btn size="sm" v="danger" onClick={() => remove(b.id)}>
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

      <div className="mt-4">
        <Banner t="warn" icon="TriangleAlert">
          {x(
            "লাইভ করার আগে মূল্য, স্টক ও ডেলিভারি নিয়ম যাচাই করুন। এখানের পরিবর্তন শুধু প্রিভিউ — ভবিষ্যতে ডেটাবেসে সংরক্ষিত হবে।",
            "Before going live, verify pricing, stock and delivery rules. Changes here are preview-only — they will be saved to the database in future.",
          )}
        </Banner>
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
