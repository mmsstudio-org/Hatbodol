// HatBodol — post flow, step 5: review. Shows the real preview card
// (uploaded photo, or the generated cover when there is no photo),
// the optional YouTube video field and the rules agreement.

"use client";

import { useT2 } from "@/lib/i18n";
import { Banner, Field, ListingCard, type Listing } from "@/components/ui";

export default function ReviewStep({
  preview,
  youtubeUrl,
  setYoutubeUrl,
  areaSlug,
  agreed,
  setAgreed,
}: {
  preview: Listing;
  youtubeUrl: string;
  setYoutubeUrl: (v: string) => void;
  areaSlug: string;
  agreed: boolean;
  setAgreed: (b: boolean) => void;
}) {
  const x = useT2();
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("পর্যালোচনা", "Review")}
      </h2>
      <ListingCard d={preview} list />
      <Field
        label={x("ভিডিও (ঐচ্ছিক YouTube লিংক)", "Video (optional YouTube link)")}
      >
        <input
          value={youtubeUrl}
          onChange={(e) => setYoutubeUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </Field>
      <div className="text-[14px] text-muted">
        {x("এলাকা", "Area")}: {areaSlug || "—"}
      </div>
      <Banner t="info">
        {x(
          "নতুন ব্যবহারকারী হিসেবে আপনার পোস্ট পর্যালোচনা হবে।",
          "As a new user your post will be reviewed.",
        )}
      </Banner>
      <label className="flex items-center gap-2 min-h-[44px] cursor-pointer text-[14px]">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="w-5 h-5 accent-[var(--accent)]"
        />
        {x("নিয়ম মানছি", "I accept the rules")}
      </label>
    </>
  );
}
