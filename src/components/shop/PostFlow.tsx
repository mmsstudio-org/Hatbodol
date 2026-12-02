"use client";

import Link from "next/link";
import { useState } from "react";
import { useT2, useLang, num, type Bi } from "@/lib/i18n";
import { CATEGORIES, LISTINGS } from "@/lib/data";
import {
  Badge,
  Banner,
  Book,
  Btn,
  CascadeLocation,
  Check,
  Chip,
  Field,
  Icon,
  ListingCard,
  NativeSelect,
  P,
  type Listing,
} from "@/components/ui";

type Cond = "new" | "good" | "fair";

const COND_LABEL: Record<Cond, Bi> = {
  new: ["নতুনের মতো", "Like new"],
  good: ["ভালো", "Good"],
  fair: ["মোটামুটি", "Fair"],
};

export default function PostFlow() {
  const x = useT2();
  const lang = useLang();
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [photos, setPhotos] = useState(2);
  const [title, setTitle] = useState("HSC পদার্থবিজ্ঞান ১ম পত্র");
  const [author, setAuthor] = useState("ড. শাহজাহান তপন");
  const [category, setCategory] = useState("hsc");
  const [edition, setEdition] = useState("2022");
  const [cond, setCond] = useState<Cond>("good");
  const [desc, setDesc] = useState(
    "কোনো পাতা ছেঁড়া নেই। কয়েকটি পাতায় পেন্সিলের দাগ আছে।",
  );
  const [price, setPrice] = useState("350");
  const [original, setOriginal] = useState("850");

  const steps: Bi[] = [
    ["ছবি", "Photos"],
    ["বিবরণ", "Details"],
    ["দাম", "Price"],
    ["এলাকা", "Location"],
    ["পর্যালোচনা", "Review"],
  ];

  const priceN = Number(price) || 0;
  const originalN = Number(original) || 0;
  const savingsPct =
    originalN > 0 ? Math.round((1 - priceN / originalN) * 100) : 0;
  const cat = CATEGORIES.find((c) => c.key === category) ?? CATEGORIES[2];

  const phoneDetected = /\d{5,}/.test(desc.replace(/[০-৯]+/g, ""));

  const preview: Listing = {
    ...LISTINGS[0],
    t: title || LISTINGS[0].t,
    a: author || LISTINGS[0].a,
    cat: cat.label,
    c: cond,
    p: priceN || 0,
    o: originalN || undefined,
  };

  if (done) {
    return (
      <div className="container py-16">
        <div className="max-w-[560px] grid gap-4 justify-items-center text-center">
        <span className="w-16 h-16 rounded-full bg-accent-s text-accent grid place-items-center">
          <Icon n="Hourglass" s={32} />
        </span>
        <h1 className="font-serif font-bold text-[22px] leading-snug">
          {x(
            "পর্যালোচনায় আছে, ২৪ ঘণ্টার মধ্যে সক্রিয় হবে",
            "In review, goes active within 24 hours",
          )}
        </h1>
        <p className="text-[14px] text-muted">
          {x(
            "বিশ্বস্ত হতে ২টি নিশ্চিত লেনদেন লাগবে। তারপর সরাসরি সক্রিয় হবে।",
            "After 2 confirmed deals you become trusted and posts go live instantly.",
          )}
        </p>
        <Badge t="info" icon="Hourglass">
          {x("পর্যালোচনায়", "Under Review")}
        </Badge>
        <div className="flex gap-2">
          <Link
            href="/my-listings"
            className="inline-flex items-center h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
          >
            {x("আমার বিজ্ঞাপনে যান", "Go to My Listings")}
          </Link>
          <Link
            href="/listings"
            className="inline-flex items-center h-11 px-4 rounded-[6px] border border-line font-semibold"
          >
            {x("বইয়ের তালিকায় ফিরুন", "Back to listings")}
          </Link>
        </div>
        </div>
      </div>
    );
  }

  const form = (
    <div className="grid gap-4">
      {step === 1 && (
        <>
          <h2 className="font-serif font-bold text-[20px]">
            {x("বইয়ের ছবি", "Photos")}
          </h2>
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPhotos(i < photos ? i : i + 1)}
                className={`aspect-square rounded-lg overflow-hidden relative border cursor-pointer ${
                  i < photos
                    ? "border-line"
                    : "border-dashed border-muted grid place-items-center text-muted"
                }`}
              >
                {i < photos ? (
                  <>
                    <Book
                      title={[x("পদার্থ", "Physics"), x("পেছন", "Back")][i] || ""}
                      i={i}
                      small
                    />
                    {i === 0 && (
                      <span className="absolute bottom-0 inset-x-0 text-[10px] bg-accent text-accent-c text-center">
                        {x("কভার", "Cover")}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="grid justify-items-center">
                    <Icon n="ImagePlus" />
                    <span className="text-[10px]">
                      {x("যোগ করুন", "Add")}
                    </span>
                  </span>
                )}
              </button>
            ))}
          </div>
          <p className="text-[13px] text-muted">
            {x(
              "প্রথম ছবিটি কভার হবে। কভার, ভেতরের পাতা ও পেছন তুলুন।",
              "The first photo is the cover. Add front, inside and back.",
            )}
          </p>
        </>
      )}

      {step === 2 && (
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
                options={CATEGORIES.filter((c) => c.key !== "all").map((c) => ({
                  value: c.key,
                  label: x(c.label[0], c.label[1]),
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
      )}

      {step === 3 && (
        <>
          <h2 className="font-serif font-bold text-[20px]">
            {x("দাম", "Price")}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label={x("আপনার দাম (৳)", "Your price (৳)")}>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="numeric"
                className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
            </Field>
            <Field label={x("নতুন দাম (৳)", "Original price (৳)")}>
              <input
                value={original}
                onChange={(e) => setOriginal(e.target.value)}
                inputMode="numeric"
                className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
            </Field>
          </div>
          <div className="flex justify-between bg-accent-s rounded-lg px-3 h-11 items-center">
            <span>{x("সাশ্রয়", "Savings")}</span>
            <b>
              {lang === "bn" ? num(savingsPct, "bn") : savingsPct}%
            </b>
          </div>
          <Banner t="info" icon="Scale">
            {x(
              "একই রকম বইয়ের গড় দাম ৳৩০০-৪০০। আপনার দাম ঠিক আছে।",
              "Similar books sell for ৳300-400. Your price is fair.",
            )}
          </Banner>
        </>
      )}

      {step === 4 && (
        <>
          <h2 className="font-serif font-bold text-[20px]">
            {x("এলাকা", "Location")}
          </h2>
          <CascadeLocation />
          <p className="text-[13px] text-muted">
            {x(
              "শুধু এলাকা দেখানো হবে, নির্দিষ্ট ঠিকানা নয়।",
              "Only the area is shown, not your exact address.",
            )}
          </p>
        </>
      )}

      {step === 5 && (
        <>
          <h2 className="font-serif font-bold text-[20px]">
            {x("পর্যালোচনা", "Review")}
          </h2>
          <ListingCard d={preview} list />
          <Banner t="info">
            {x(
              "নতুন ব্যবহারকারী হিসেবে আপনার পোস্ট পর্যালোচনা হবে।",
              "As a new user your post will be reviewed.",
            )}
          </Banner>
          <Check on label={x("নিয়ম মানছি", "I accept the rules")} />
        </>
      )}
    </div>
  );

  return (
    <div className="container py-4 md:py-6">
      <div className="max-w-[1000px]">
      <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-4">
        {x("পোস্ট করুন", "Post a book")}
      </h1>

      <div className="flex gap-1 mb-2">
        {steps.map((s, i) => (
          <div key={s[1]} className="flex-1">
            <div
              className={`h-1 rounded-full ${
                i < step - 1 ? "bg-accent" : i === step - 1 ? "bg-accent" : "bg-line"
              }`}
            />
            <div
              className={`text-[12px] mt-1 hidden sm:block ${
                i === step - 1 ? "font-semibold" : "text-muted"
              }`}
            >
              {x(s[0], s[1])}
            </div>
          </div>
        ))}
      </div>
      <div className="text-[12px] text-muted mb-5 sm:hidden">
        <P v={step} />/<P v={5} /> · {x(steps[step - 1][0], steps[step - 1][1])}
      </div>

      <div className="grid lg:grid-cols-[1fr_300px] gap-6">
        <div className="min-w-0">{form}</div>
        <aside className="hidden lg:block">
          <div className="sticky top-20">
            <div className="text-[13px] text-muted mb-2">
              {x("প্রিভিউ", "Preview")}
            </div>
            <ListingCard d={preview} />
          </div>
        </aside>
      </div>

      <div className="mt-6 flex gap-2">
        <Btn
          v="secondary"
          full
          st={step === 1 ? "disabled" : "default"}
          onClick={() => step > 1 && setStep(step - 1)}
        >
          {x("আগের", "Back")}
        </Btn>
        <Btn full onClick={() => (step < 5 ? setStep(step + 1) : setDone(true))}>
          {step === 5 ? x("জমা দিন", "Submit") : x("পরের ধাপ", "Next")}
        </Btn>
      </div>
      </div>
    </div>
  );
}