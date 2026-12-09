"use client";

import { useT2, type Bi } from "@/lib/i18n";
import { Chip, Field, NativeSelect, P } from "@/components/ui";

export type Cond = "new" | "good" | "fair";

const COND_LABEL: Record<Cond, Bi> = {
  new: ["নতুনের মতো", "Like new"],
  good: ["ভালো", "Good"],
  fair: ["মোটামুটি", "Fair"],
};

export default function DetailsStep({
  title,
  setTitle,
  author,
  setAuthor,
  category,
  setCategory,
  edition,
  setEdition,
  cond,
  setCond,
  desc,
  setDesc,
  phoneDetected,
  categories,
}: {
  title: string;
  setTitle: (v: string) => void;
  author: string;
  setAuthor: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  edition: string;
  setEdition: (v: string) => void;
  cond: Cond;
  setCond: (v: Cond) => void;
  desc: string;
  setDesc: (v: string) => void;
  phoneDetected: boolean;
  categories: { key: string; labelBn: string; labelEn: string }[];
}) {
  const x = useT2();
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("বিবরণ", "Details")}
      </h2>
      <Field label={x("বইয়ের নাম", "Title")}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </Field>
      <Field label={x("লেখক", "Author")}>
        <input
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={x("বিভাগ", "Category")}>
          <NativeSelect
            value={category}
            onChange={setCategory}
            options={categories.map((c) => ({
              value: c.key,
              label: x(c.labelBn, c.labelEn),
            }))}
          />
        </Field>
        <Field label={x("সংস্করণ", "Edition")}>
          <input
            value={edition}
            onChange={(e) => setEdition(e.target.value)}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </Field>
      </div>
      <div>
        <div className="text-[13px] font-medium mb-1">
          {x("অবস্থা", "Condition")}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(Object.keys(COND_LABEL) as Cond[]).map((c) => (
            <Chip key={c} on={cond === c} onClick={() => setCond(c)}>
              {x(COND_LABEL[c][0], COND_LABEL[c][1])}
            </Chip>
          ))}
        </div>
      </div>
      <Field
        label={x("বর্ণনা", "Description")}
        hint={x(
          "বর্ণনায় ফোন নম্বর বা ঠিকানা দেওয়া যাবে না",
          "No phone number or address in description",
        )}
        err={
          phoneDetected
            ? x(
                "ফোন নম্বরের মতো কিছু পাওয়া গেছে, সরিয়ে দিন",
                "Something like a phone number was found, remove it",
              )
            : undefined
        }
      >
        <textarea
          value={desc}
          maxLength={300}
          onChange={(e) => setDesc(e.target.value)}
          rows={4}
          className={`w-full p-3 rounded-lg bg-surface border outline-none text-[15px] resize-none ${
            phoneDetected ? "border-bad" : "border-line focus:border-accent"
          }`}
        />
        <div className="text-right text-[12px] text-muted">
          <P v={desc.length} />/<P v={300} />
        </div>
      </Field>
    </>
  );
}
