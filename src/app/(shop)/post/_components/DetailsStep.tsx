"use client";

import { num, useLang, useT2, type Bi } from "@/lib/i18n";
import {
  LISTING_AUTHOR_LIMIT,
  LISTING_BUNDLE_TEXT_LIMIT,
  LISTING_DESCRIPTION_LIMIT,
  LISTING_EDITION_LIMIT,
  LISTING_SWAP_WANTED_LIMIT,
  LISTING_TITLE_LIMIT,
} from "@/lib/listing-limits";
import { Btn, Chip, Field, NativeSelect, P, SkeletonBlock } from "@/components/ui";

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
  categoriesLoading = false,
  categoriesError = false,
  onRetryCategories,
  moduleKey = "books",
  gender = "",
  setGender,
  swapWanted = "",
  setSwapWanted,
  bundleText = "",
  setBundleText,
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
  categoriesLoading?: boolean;
  categoriesError?: boolean;
  onRetryCategories?: () => void;
  /** Phase 4: module flag key; non-book modules hide the
   *  author/category/edition fields and show their own fields. */
  moduleKey?: string;
  gender?: "MALE" | "FEMALE" | "";
  setGender?: (v: "MALE" | "FEMALE") => void;
  swapWanted?: string;
  setSwapWanted?: (v: string) => void;
  bundleText?: string;
  setBundleText?: (v: string) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const counter = (v: string, limit: number) =>
    `${num(v.length, lang)}/${num(limit, lang)}`;
  const isBook = moduleKey === "books";
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("বিবরণ", "Details")}
      </h2>
      <Field
        label={`${
          isBook ? x("বইয়ের নাম", "Title") : x("শিরোনাম", "Title")
        } · ${counter(title, LISTING_TITLE_LIMIT)}`}
        hint={x(
          `সর্বোচ্চ ${num(LISTING_TITLE_LIMIT, lang)} অক্ষর`,
          `Maximum ${LISTING_TITLE_LIMIT} characters`,
        )}
      >
        <input
          value={title}
          maxLength={LISTING_TITLE_LIMIT}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </Field>
      {isBook && (
        <>
          <Field
            label={`${x("লেখক", "Author")} · ${counter(author, LISTING_AUTHOR_LIMIT)}`}
            hint={x(
              `সর্বোচ্চ ${num(LISTING_AUTHOR_LIMIT, lang)} অক্ষর`,
              `Maximum ${LISTING_AUTHOR_LIMIT} characters`,
            )}
          >
            <input
              value={author}
              maxLength={LISTING_AUTHOR_LIMIT}
              onChange={(e) => setAuthor(e.target.value)}
              className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label={x("বিভাগ", "Category")}
              err={
                categoriesError
                  ? x("বিভাগ লোড হয়নি, আবার চেষ্টা করুন", "Categories did not load, please retry")
                  : !categoriesLoading && categories.length === 0
                    ? x("এখনো কোনো বিভাগ নেই", "No categories available yet")
                    : undefined
              }
            >
              {categoriesLoading && categories.length === 0 ? (
                <div
                  aria-busy="true"
                  aria-label={x("বিভাগ লোড হচ্ছে", "Loading categories")}
                >
                  <SkeletonBlock className="h-11 w-full rounded-lg" />
                </div>
              ) : (
                <>
                  <NativeSelect
                    value={category}
                    onChange={setCategory}
                    placeholder={x("বিভাগ বেছে নিন", "Choose a category")}
                    disabled={categories.length === 0}
                    options={categories.map((c) => ({
                      value: c.key,
                      label: x(c.labelBn, c.labelEn),
                    }))}
                  />
                  {categoriesError && onRetryCategories && (
                    <Btn size="sm" v="secondary" onClick={onRetryCategories}>
                      {x("আবার চেষ্টা", "Retry")}
                    </Btn>
                  )}
                </>
              )}
            </Field>
            <Field label={`${x("সংস্করণ", "Edition")} · ${counter(edition, LISTING_EDITION_LIMIT)}`}>
              <input
                value={edition}
                maxLength={LISTING_EDITION_LIMIT}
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
          <p className="text-[13px] text-muted">
            {x(
              "বাসা দেখতে যাওয়ার আগে মালিকের সম্মতি লাগবে। সঠিক ঠিকানা ততক্ষণ লুকানো থাকবে। আগাম টাকা নেওয়া যাবে না।",
              "A home visit needs the owner's acceptance first. The exact address stays hidden until then. No advance payment.",
            )}
          </p>
        </>
      )}
      {moduleKey === "book_swap" && (
        <Field
          label={`${x("বিনিময়ে কোন বই চান? (আবশ্যক)", "Which book do you want in exchange? (required)")} · ${counter(swapWanted, LISTING_SWAP_WANTED_LIMIT)}`}
        >
          <input
            value={swapWanted}
            maxLength={LISTING_SWAP_WANTED_LIMIT}
            onChange={(e) => setSwapWanted?.(e.target.value)}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </Field>
      )}
      {moduleKey === "mess_leaving_bundle" && (
        <Field
          label={`${x("বান্ডেলে কী কী আছে? (প্রতি লাইনে একটি)", "What is in the bundle? (one item per line)")} · ${counter(bundleText, LISTING_BUNDLE_TEXT_LIMIT)}`}
          hint={x(`যেমন: খাট, টেবিল, চেয়ার। সর্বোচ্চ ${num(20, lang)}টি জিনিস`, "e.g. bed, table, chair. At most 20 items")}
        >
          <textarea
            value={bundleText}
            maxLength={LISTING_BUNDLE_TEXT_LIMIT}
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
        label={`${x("বর্ণনা", "Description")} · ${counter(desc, LISTING_DESCRIPTION_LIMIT)}`}
        hint={x(
          `বর্ণনায় ফোন নম্বর বা ঠিকানা দেওয়া যাবে না। সর্বোচ্চ ${num(LISTING_DESCRIPTION_LIMIT, lang)} অক্ষর`,
          `No phone number or address in description. Maximum ${LISTING_DESCRIPTION_LIMIT} characters`,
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
          maxLength={LISTING_DESCRIPTION_LIMIT}
          onChange={(e) => setDesc(e.target.value)}
          rows={4}
          className={`w-full p-3 rounded-lg bg-surface border outline-none text-[15px] resize-none ${
            phoneDetected ? "border-bad" : "border-line focus:border-accent"
          }`}
        />
        <div className="text-right text-[12px] text-muted">
          <P v={desc.length} />/<P v={LISTING_DESCRIPTION_LIMIT} />
        </div>
      </Field>
    </>
  );
}
