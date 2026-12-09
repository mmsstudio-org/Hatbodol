// HatBodol — admin new-books inventory, wired to the real database.
// GET /api/admin/new-books lists stock; POST adds a book; PATCH
// restocks / marks out; DELETE removes. The header switch toggles
// the real new_books module flag (PATCH /api/admin/modules). Section
// toggles only choose which shelves are shown here.

"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { NEW_BOOK_SECTIONS, type NewBook } from "@/lib/data";
import { Banner, Icon } from "@/components/ui";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import AddBookForm, { type BookForm } from "./AddBookForm";
import InventoryList from "./InventoryList";
import NewBooksHeader from "./NewBooksHeader";
import NewBooksKpis from "./NewBooksKpis";
import SectionShelves from "./SectionShelves";

const statusOf = (stock: number): NewBook["status"] =>
  stock <= 0 ? "out" : stock <= 8 ? "low" : "in-stock";

interface ApiNewBook {
  id: string;
  title: string;
  author: string;
  publisher: string;
  price: number;
  mrp: number;
  stock: number;
  status: string;
  coverIndex: number;
  sectionKey: string;
}

function toUi(b: ApiNewBook, i: number): NewBook {
  return {
    id: b.id,
    t: b.title,
    a: b.author,
    publisher: b.publisher,
    section: b.sectionKey,
    price: b.price,
    mrp: b.mrp,
    stock: b.stock,
    i: b.coverIndex ?? i % 5,
    status: statusOf(b.stock),
  };
}

export default function AdminNewBooks() {
  const x = useT2();

  const [enabled, setEnabled] = useState(false);
  const [sections, setSections] = useState<string[]>(
    NEW_BOOK_SECTIONS.map((s) => s.key),
  );
  const [books, setBooks] = useState<NewBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  // Set when the delete API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries the same delete once.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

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
    let cancelled = false;
    fetch("/api/admin/new-books")
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as { items: ApiNewBook[] };
        setBooks(data.items.map((b, i) => toUi(b, i)));
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    fetch("/api/admin/modules")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        const mods = (d as { modules: { key: string; isEnabled: boolean }[] })
          .modules;
        setEnabled(mods.find((m) => m.key === "new_books")?.isEnabled ?? false);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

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

  const toggleEnabled = (on: boolean) => {
    setEnabled(on);
    fetch("/api/admin/modules/new_books", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isEnabled: on }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("toggle failed");
        setToast(
          on
            ? x("নতুন বই চালু হয়েছে", "New Books enabled")
            : x("নতুন বই বন্ধ হয়েছে", "New Books disabled"),
        );
      })
      .catch(() => {
        setEnabled(!on);
        setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));
      });
  };

  const addBook = () => {
    if (!form.t.trim()) {
      setToast(x("বইয়ের নাম দিন", "Enter a book title"));
      return;
    }
    const price = Number(form.price) || Number(form.mrp) || 0;
    fetch("/api/admin/new-books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.t.trim(),
        author: form.a.trim(),
        publisher: form.publisher.trim(),
        sectionKey: form.section,
        price,
        mrp: Number(form.mrp) || price,
        stock: Number(form.stock) || 0,
      }),
    })
      .then((res) =>
        res.json().then((d) => ({ ok: res.ok, data: d as { error?: string; book?: ApiNewBook } })),
      )
      .then(({ ok, data }) => {
        if (!ok || !data.book) {
          setToast(data.error ?? x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));
          return;
        }
        setBooks((prev) => [toUi(data.book as ApiNewBook, prev.length), ...prev]);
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
      })
      .catch(() =>
        setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")),
      );
  };

  const patchBook = (id: string, body: Record<string, unknown>, okMsg: string) => {
    fetch(`/api/admin/new-books/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((res) => {
        if (!res.ok) throw new Error("patch failed");
        return res.json();
      })
      .then((d) => {
        const book = (d as { book: ApiNewBook }).book;
        setBooks((prev) =>
          prev.map((b) => (b.id === id ? toUi(book, 0) : b)),
        );
        setToast(okMsg);
      })
      .catch(() =>
        setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")),
      );
  };

  const restock = (id: string) => {
    const b = books.find((v) => v.id === id);
    if (!b) return;
    patchBook(id, { stock: b.stock + 5 }, x("স্টক বাড়ানো হয়েছে", "Stock increased"));
  };

  const markOut = (id: string) => {
    patchBook(id, { stock: 0, status: "out" }, x("স্টক শেষ হিসেবে চিহ্নিত", "Marked as sold out"));
  };

  const remove = (id: string) => {
    fetch(`/api/admin/new-books/${id}`, { method: "DELETE" })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => remove(id));
          return;
        }
        if (!res.ok) throw new Error("delete failed");
        setBooks((prev) => prev.filter((b) => b.id !== id));
        setToast(x("বই সরানো হয়েছে", "Book removed"));
      })
      .catch(() =>
        setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")),
      );
  };

  return (
    <div>
      <NewBooksHeader enabled={enabled} onChange={toggleEnabled} />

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

      {loading ? (
        <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>
      ) : (
        <>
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
        </>
      )}

      <div className="mt-4">
        <Banner t="warn" icon="TriangleAlert">
          {x(
            "লাইভ করার আগে মূল্য, স্টক ও ডেলিভারি নিয়ম যাচাই করুন।",
            "Before going live, verify pricing, stock and delivery rules.",
          )}
        </Banner>
      </div>

      {totpRetry && (
        <TotpConfirmModal
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}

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
