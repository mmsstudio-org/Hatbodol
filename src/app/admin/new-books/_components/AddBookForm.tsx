"use client";

import type { Dispatch, SetStateAction } from "react";
import { useT2 } from "@/lib/i18n";
import { NEW_BOOK_SECTIONS } from "@/lib/data";
import { Btn, Icon, NativeSelect } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export type BookForm = {
  t: string;
  a: string;
  publisher: string;
  section: string;
  mrp: string;
  price: string;
  stock: string;
};

export default function AddBookForm({
  form,
  setForm,
  onAdd,
}: {
  form: BookForm;
  setForm: Dispatch<SetStateAction<BookForm>>;
  onAdd: () => void;
}) {
  const x = useT2();

  return (
    <Card className="mt-4">
      <div className="font-semibold mb-3 flex items-center gap-2">
        <Icon n="Plus" s={18} c="text-accent" />
        {x("নতুন বই যোগ করুন", "Add a new book")}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid min-w-0 gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("বইয়ের নাম", "Title")}
          </span>
          <input
            value={form.t}
            onChange={(e) => setForm((f) => ({ ...f, t: e.target.value }))}
            placeholder={x("যেমন: HSC পদার্থবিজ্ঞান ১ম পত্র", "e.g. HSC Physics 1st Paper")}
            className="h-11 w-full min-w-0 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </label>
        <label className="grid min-w-0 gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("লেখক", "Author")}
          </span>
          <input
            value={form.a}
            onChange={(e) => setForm((f) => ({ ...f, a: e.target.value }))}
            className="h-11 w-full min-w-0 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </label>
        <label className="grid min-w-0 gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("প্রকাশনী", "Publisher")}
          </span>
          <input
            value={form.publisher}
            onChange={(e) =>
              setForm((f) => ({ ...f, publisher: e.target.value }))
            }
            className="h-11 w-full min-w-0 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </label>
        <label className="grid min-w-0 gap-1 content-start">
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
        <div className="grid grid-cols-3 gap-3 md:col-span-2">
          <label className="grid min-w-0 gap-1 content-start">
            <span className="text-[13px] font-medium">
              {x("মূল দাম", "MRP")}
            </span>
            <input
              value={form.mrp}
              inputMode="numeric"
              onChange={(e) => setForm((f) => ({ ...f, mrp: e.target.value }))}
              placeholder="BDT"
              className="h-11 w-full min-w-0 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </label>
          <label className="grid min-w-0 gap-1 content-start">
            <span className="text-[13px] font-medium">
              {x("বিক্রয় দাম", "Price")}
            </span>
            <input
              value={form.price}
              inputMode="numeric"
              onChange={(e) =>
                setForm((f) => ({ ...f, price: e.target.value }))
              }
              placeholder="BDT"
              className="h-11 w-full min-w-0 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </label>
          <label className="grid min-w-0 gap-1 content-start">
            <span className="text-[13px] font-medium">
              {x("স্টক", "Stock")}
            </span>
            <input
              value={form.stock}
              inputMode="numeric"
              onChange={(e) =>
                setForm((f) => ({ ...f, stock: e.target.value }))
              }
              className="h-11 w-full min-w-0 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </label>
        </div>
      </div>
      <div className="mt-3">
        <Btn icon="Plus" onClick={onAdd}>
          {x("বই যোগ করুন", "Add book")}
        </Btn>
      </div>
    </Card>
  );
}
