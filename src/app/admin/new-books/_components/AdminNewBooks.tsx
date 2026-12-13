// HatBodol — admin new-books inventory, wired to the real database.
// GET /api/admin/new-books lists stock; POST adds a book; PATCH
// restocks / marks out; DELETE removes. The header switch toggles
// the real new_books module flag (PATCH /api/admin/modules). Section
// toggles only choose which shelves are shown here.

"use client";

import { toast } from "react-toastify";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { NEW_BOOK_SECTIONS, type NewBook } from "@/lib/data";
import { Banner, Pagination, SkeletonCardGrid, SkeletonForm, SkeletonTable } from "@/components/ui";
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

// The new-books API has no paging; the inventory list still
// paginates client-side with the shared component, 10 per page.
// (SectionShelves above it is a shelf overview, not a list, so it
// keeps showing every section.)
const PER_PAGE = 10;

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
  const queryClient = useQueryClient();

  const [sections, setSections] = useState<string[]>(
    NEW_BOOK_SECTIONS.map((s) => s.key),
  );
  const [page, setPage] = useState(1);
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

  const { data: booksData, isPending: loading } = useQuery({
    queryKey: ["admin", "new-books"],
    queryFn: () =>
      apiGet<{ items: ApiNewBook[] }>("/api/admin/new-books"),
  });
  const books: NewBook[] = (booksData?.items ?? []).map((b, i) => toUi(b, i));
  // The new_books flag, shared with the Modules page query.
  const { data: modulesData, isPending: modulesLoading } = useQuery({
    queryKey: ["admin", "modules"],
    queryFn: () =>
      apiGet<{ modules: { key: string; isEnabled: boolean }[] }>(
        "/api/admin/modules",
      ),
  });
  const enabled =
    modulesData?.modules.find((m) => m.key === "new_books")?.isEnabled ?? false;

  const toggleSection = (key: string) =>
    setSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  const totalPages = Math.max(1, Math.ceil(books.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedBooks = books.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const totalStock = books.reduce((a, b) => a + b.stock, 0);
  const lowStock = books.filter((b) => b.status !== "in-stock").length;

  const toggleEnabledMutation = useMutation({
    mutationFn: (on: boolean) =>
      apiSend("/api/admin/modules/new_books", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled: on }),
      }),
    onSuccess: (_d, on) => {
      toast.success(
        on
          ? x("নতুন বই চালু হয়েছে", "New Books enabled")
          : x("নতুন বই বন্ধ হয়েছে", "New Books disabled"),
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "modules"] });
      void queryClient.invalidateQueries({ queryKey: ["modules"] });
    },
    onError: () => {
      toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));
    },
  });

  const toggleEnabled = (on: boolean) => {
    toggleEnabledMutation.mutate(on);
  };

  const addBookMutation = useMutation({
    mutationFn: (body: {
      title: string;
      author: string;
      publisher: string;
      sectionKey: string;
      price: number;
      mrp: number;
      stock: number;
    }) =>
      apiSend<{ book: ApiNewBook }>("/api/admin/new-books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData<{ items: ApiNewBook[] }>(
        ["admin", "new-books"],
        (old) =>
          old ? { ...old, items: [data.book, ...old.items] } : old,
      );
      setForm({
        t: "",
        a: "",
        publisher: "",
        section: form.section,
        mrp: "",
        price: "",
        stock: "",
      });
      toast.success(x("নতুন বই যোগ হয়েছে", "New book added"));
    },
    onError: (e) => {
      toast.error(e.message || x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));
    },
  });

  const addBook = () => {
    if (!form.t.trim()) {
      toast.error(x("বইয়ের নাম দিন", "Enter a book title"));
      return;
    }
    const price = Number(form.price) || Number(form.mrp) || 0;
    addBookMutation.mutate({
      title: form.t.trim(),
      author: form.a.trim(),
      publisher: form.publisher.trim(),
      sectionKey: form.section,
      price,
      mrp: Number(form.mrp) || price,
      stock: Number(form.stock) || 0,
    });
  };

  const patchBookMutation = useMutation({
    mutationFn: (values: {
      id: string;
      body: Record<string, unknown>;
      okMsg: string;
    }) =>
      apiSend<{ book: ApiNewBook }>(`/api/admin/new-books/${values.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values.body),
      }),
    onSuccess: (d, values) => {
      queryClient.setQueryData<{ items: ApiNewBook[] }>(
        ["admin", "new-books"],
        (old) =>
          old
            ? {
                ...old,
                items: old.items.map((b) =>
                  b.id === values.id ? d.book : b,
                ),
              }
            : old,
      );
      toast.success(values.okMsg);
    },
    onError: () => {
      toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));
    },
  });

  const patchBook = (id: string, body: Record<string, unknown>, okMsg: string) => {
    patchBookMutation.mutate({ id, body, okMsg });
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
        queryClient.setQueryData<{ items: ApiNewBook[] }>(
          ["admin", "new-books"],
          (old) =>
            old
              ? { ...old, items: old.items.filter((b) => b.id !== id) }
              : old,
        );
        toast.success(x("বই সরানো হয়েছে", "Book removed"));
      })
      .catch(() =>
        toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")),
      );
  };

  return (
    <div>
      <NewBooksHeader enabled={enabled} loading={modulesLoading} onChange={toggleEnabled} />

      {!modulesLoading && (
        <Banner
          t="info"
          icon="Info"
          title={
            enabled
              ? x("মডিউল লাইভ আছে", "Module is live")
              : x("এটি একটি প্রস্তুতিমূলক মডিউল", "This is a preparatory module")
          }
        >
          {enabled
            ? x(
                "ব্যবহারকারীরা এখন স্টোরফ্রন্টে নতুন বইয়ের সেকশন দেখতে পাচ্ছেন।",
                "Users can now see the New Books section on the storefront.",
              )
            : x(
                "এখনো ব্যবহারকারীদের কাছে নতুন বই দেখানো হচ্ছে না। মডিউল চালু করলে স্টোরফ্রন্টে “নতুন বই” সেকশন দেখা যাবে।",
                "New books are not shown to users yet. Enable the module to show the New Books section on the storefront.",
              )}
        </Banner>
      )}

      {loading ? (
        <div className="grid gap-4">
          <SkeletonCardGrid cards={4} image={false} label={x("নতুন বইয়ের হিসাব লোড হচ্ছে", "Loading new book totals")} className="grid grid-cols-2 gap-3 xl:grid-cols-4" />
          <SkeletonTable rows={6} columns={4} label={x("ইনভেন্টরি লোড হচ্ছে", "Loading inventory")} />
          <SkeletonForm fields={3} label={x("বই যোগ করার ফর্ম লোড হচ্ছে", "Loading add book form")} />
        </div>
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
            books={pagedBooks}
            onRestock={restock}
            onMarkOut={markOut}
            onRemove={remove}
          />
          <div className="mt-4">
            <Pagination
              page={safePage}
              totalPages={totalPages}
              total={books.length}
              perPage={PER_PAGE}
              onChange={setPage}
            />
          </div>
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

      
    </div>
  );
}
