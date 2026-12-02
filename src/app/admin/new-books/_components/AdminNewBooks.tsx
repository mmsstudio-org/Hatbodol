"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { NEW_BOOK_SECTIONS, NEW_BOOKS, type NewBook } from "@/lib/data";
import { Banner, Icon } from "@/components/ui";
import AddBookForm, { type BookForm } from "./AddBookForm";
import InventoryList from "./InventoryList";
import NewBooksHeader from "./NewBooksHeader";
import NewBooksKpis from "./NewBooksKpis";
import SectionShelves from "./SectionShelves";

const statusOf = (stock: number): NewBook["status"] =>
  stock <= 0 ? "out" : stock <= 8 ? "low" : "in-stock";

export default function AdminNewBooks() {
  const x = useT2();

  const [enabled, setEnabled] = useState(false);
  const [sections, setSections] = useState<string[]>(
    NEW_BOOK_SECTIONS.map((s) => s.key),
  );
  const [books, setBooks] = useState<NewBook[]>(NEW_BOOKS);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState<BookForm>({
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
      <NewBooksHeader enabled={enabled} onChange={setEnabled} />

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

      <NewBooksKpis
        titles={books.length}
        totalStock={totalStock}
        lowStock={lowStock}
        activeSections={sections.length}
      />

      <SectionShelves
        sections={sections}
        books={books}
        onToggle={toggleSection}
      />

      <AddBookForm form={form} setForm={setForm} onAdd={addBook} />

      <InventoryList
        books={books}
        onRestock={restock}
        onMarkOut={markOut}
        onRemove={remove}
      />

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
