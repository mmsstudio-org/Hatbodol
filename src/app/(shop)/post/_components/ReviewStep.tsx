// HatBodol — post flow, step 5: review. Shows the real preview card
// (uploaded photo, or the generated cover when there is no photo),
// the optional YouTube video field and the rules agreement.

"use client";

import { num, useLang, useT2 } from "@/lib/i18n";
import { LISTING_URL_LIMIT } from "@/lib/listing-limits";
import { Banner, Field, ListingCard, Switch, type Listing } from "@/components/ui";

export default function ReviewStep({
  preview,
  youtubeUrl,
  setYoutubeUrl,
  areaLabel,
  agreed,
  setAgreed,
}: {
  preview: Listing;
  youtubeUrl: string;
  setYoutubeUrl: (v: string) => void;
  areaLabel: string;
  agreed: boolean;
  setAgreed: (b: boolean) => void;
}) {
  const x = useT2();
  const lang = useLang();
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("পর্যালোচনা", "Review")}
      </h2>
      <ListingCard d={preview} list />
      <Field
        label={`${x("ভিডিও (ঐচ্ছিক YouTube লিংক)", "Video (optional YouTube link)")} · ${num(youtubeUrl.length, lang)}/${num(LISTING_URL_LIMIT, lang)}`}
      >
        <input
          value={youtubeUrl}
          maxLength={LISTING_URL_LIMIT}
          onChange={(e) => setYoutubeUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </Field>
      <div className="text-[14px] text-muted">
        {x("এলাকা", "Area")}: {areaLabel || x("বেছে নেওয়া হয়নি", "Not chosen")}
      </div>
      <Banner t="info">
        {x(
          "নতুন ব্যবহারকারী হিসেবে আপনার পোস্ট পর্যালোচনা হবে।",
          "As a new user your post will be reviewed.",
        )}
      </Banner>
      <div className="flex items-center gap-3 min-h-[44px] text-[14px]">
        <Switch on={agreed} onChange={setAgreed} />
        <span>{x("নিয়ম মানছি", "I accept the rules")}</span>
      </div>
    </>
  );
}
