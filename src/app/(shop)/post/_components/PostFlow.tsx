"use client";

import { useState } from "react";
import { useT2, type Bi } from "@/lib/i18n";
import { CATEGORIES, LISTINGS } from "@/lib/data";
import { Btn, ListingCard, type Listing } from "@/components/ui";
import StepperHeader from "./StepperHeader";
import PhotoStep from "./PhotoStep";
import DetailsStep, { type Cond } from "./DetailsStep";
import PriceStep from "./PriceStep";
import LocationStep from "./LocationStep";
import ReviewStep from "./ReviewStep";
import PostDone from "./PostDone";

export default function PostFlow() {
  const x = useT2();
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
    return <PostDone />;
  }

  const form = (
    <div className="grid gap-4">
      {step === 1 && <PhotoStep photos={photos} setPhotos={setPhotos} />}

      {step === 2 && (
        <DetailsStep
          title={title}
          setTitle={setTitle}
          author={author}
          setAuthor={setAuthor}
          category={category}
          setCategory={setCategory}
          edition={edition}
          setEdition={setEdition}
          cond={cond}
          setCond={setCond}
          desc={desc}
          setDesc={setDesc}
          phoneDetected={phoneDetected}
        />
      )}

      {step === 3 && (
        <PriceStep
          price={price}
          setPrice={setPrice}
          original={original}
          setOriginal={setOriginal}
        />
      )}

      {step === 4 && <LocationStep />}

      {step === 5 && <ReviewStep preview={preview} />}
    </div>
  );

  return (
    <div className="container py-4 md:py-6">
      <div className="max-w-[1000px]">
        <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-4">
          {x("পোস্ট করুন", "Post a book")}
        </h1>

        <StepperHeader steps={steps} step={step} />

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
