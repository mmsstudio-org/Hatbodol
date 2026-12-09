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
  moduleKey = "books",
  gender = "",
  setGender,
  swapWanted = "",
  setSwapWanted,
  bundleText = "",
  setBundleText,
  userLevel = "L0",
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
  /** Phase 4: module flag key; non-book modules hide the
   *  author/category/edition fields and show their own fields. */
  moduleKey?: string;
  gender?: "MALE" | "FEMALE" | "";
  setGender?: (v: "MALE" | "FEMALE") => void;
  swapWanted?: string;
  setSwapWanted?: (v: string) => void;
  bundleText?: string;
  setBundleText?: (v: string) => void;
  userLevel?: string;
}) {
  const x = useT2();
  const isBook = moduleKey === "books";
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("বিবরণ", "Details")}
      </h2>
      <Field
        label={
          isBook
            ? x("বইয়ের নাম", "Title")
            : x("শিরোনাম", "Title")
        }
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </Field>
      {isBook && (
        <>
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
        </>
      )}
      {moduleKey === "mess_seats" && (
        <>
          <div>
            <div className="text-[13px] font-medium mb-1">
              {x("মেসের ধরন (আবশ্যক)", "Mess type (required)")}
            </div>
            <div className="flex gap-1.5 flex-wrap">
              <Chip on={gender === "MALE"} onClick={() => setGender?.("MALE")}>
                {x("ছেলেদের মেস", "Boys mess")}
              </Chip>
              <Chip on={gender === "FEMALE"} onClick={() => setGender?.("FEMALE")}>
                {x("মেয়েদের মেস", "Girls mess")}
              </Chip>
            </div>
          </div>
          {userLevel !== "L1" && userLevel !== "L2" ? (
            <p className="text-[13px] text-bad">
              {x(
                "মেস সিট পোস্ট করতে ফোন ভেরিফিকেশন (L1) লাগবে। প্রোফাইল থেকে ফোন নম্বর যোগ করুন।",
                "Posting a mess seat needs phone verification (L1). Add your phone number from your profile.",
              )}
            </p>
          ) : (
            <p className="text-[13px] text-muted">
              {x(
                "বাসা দেখতে যাওয়ার আগে মালিকের সম্মতি লাগবে। সঠিক ঠিকানা ততক্ষণ লুকানো থাকবে। আগাম টাকা নেওয়া যাবে না।",
                "A home visit needs the owner's acceptance first. The exact address stays hidden until then. No advance payment.",
              )}
            </p>
          )}
        </>
      )}
      {moduleKey === "book_swap" && (
        <Field
          label={x("বিনিময়ে কোন বই চান? (আবশ্যক)", "Which book do you want in exchange? (required)")}
        >
          <input
            value={swapWanted}
            onChange={(e) => setSwapWanted?.(e.target.value)}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </Field>
      )}
      {moduleKey === "mess_leaving_bundle" && (
        <Field
          label={x("বান্ডেলে কী কী আছে? (প্রতি লাইনে একটি)", "What is in the bundle? (one item per line)")}
          hint={x("যেমন: খাট, টেবিল, চেয়ার", "e.g. bed, table, chair")}
        >
          <textarea
            value={bundleText}
            onChange={(e) => setBundleText?.(e.target.value)}
            rows={4}
            className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
          />
        </Field>
      )}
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
