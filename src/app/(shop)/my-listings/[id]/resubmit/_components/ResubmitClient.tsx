// HatBodol — fix and resubmit a rejected listing. Prefilled with
// the existing title, author, category, condition, price,
// description, photos, video and area; the seller fixes what the
// rejection reason points at and resubmits the SAME listing (no
// duplicate, no new weekly post slot). Area stays as it was
// unless the seller opens the cascade to change it.

"use client";

import { useEffect, useRef, useState } from "react";
import { locationPair } from "@/lib/location-display";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { apiGet } from "@/lib/api";
import { num, useT2, useLang } from "@/lib/i18n";
import {
  LISTING_AUTHOR_LIMIT,
  LISTING_BUNDLE_TEXT_LIMIT,
  LISTING_DESCRIPTION_LIMIT,
  LISTING_EDITION_LIMIT,
  LISTING_PRICE_MAX_BDT,
  LISTING_SWAP_WANTED_LIMIT,
  LISTING_TITLE_LIMIT,
  LISTING_URL_LIMIT,
} from "@/lib/listing-limits";
import { trackEvent } from "@/lib/analytics";
import { moduleMetaByEnum } from "@/lib/modules-client-meta";
import type { ApiListingDetail } from "@/lib/shop";
import {
  Banner,
  Btn,
  CascadeLocation,
  Field,
  Modal,
  NativeSelect,
  SkeletonForm,
  Switch,
} from "@/components/ui";
import PhotoStep, {
  type PostPhoto,
} from "@/app/(shop)/post/_components/PhotoStep";

interface CategoryOpt {
  key: string;
  labelBn: string;
  labelEn: string;
}

const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";

export default function ResubmitClient({ id }: { id: string }) {
  const x = useT2();
  const lang = useLang();
  const counter = (v: string, limit: number) =>
    `${num(v.length, lang)}/${num(limit, lang)}`;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("GOOD");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [description, setDescription] = useState("");
  const [edition, setEdition] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [gender, setGender] = useState("");
  const [swapWanted, setSwapWanted] = useState("");
  const [bundleText, setBundleText] = useState("");
  const [photos, setPhotos] = useState<PostPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [confirmEdit, setConfirmEdit] = useState(false);
  const [editReview, setEditReview] = useState(true);
  useEffect(() => { let c=false; fetch("/api/site-info").then((r)=>r.json()).then((d)=>{if(!c) setEditReview(d.listingEditRequiresReview !== false);}).catch(()=>null); return ()=>{c=true;}; }, []);
  const [changeArea, setChangeArea] = useState(false);
  const [newAreaSlug, setNewAreaSlug] = useState("");
  const [error, setError] = useState("");

  const { data: detail, isPending } = useQuery({
    queryKey: ["listings", id],
    queryFn: () =>
      apiGet<{ listing: ApiListingDetail }>(
        `/api/listings/${encodeURIComponent(id)}`,
      ).then((d) => d.listing),
  });
  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      apiGet<{ categories: CategoryOpt[] }>("/api/categories").then(
        (d) => (Array.isArray(d?.categories) ? d.categories : []),
      ),
  });

  const prefilled = useRef(false);
  useEffect(() => {
    if (!detail || prefilled.current) return;
    prefilled.current = true;
    setTitle(detail.title);
    setAuthor(detail.author ?? "");
    setCategory(detail.categoryKey);
    setCondition(detail.condition);
    setPrice(String(detail.price));
    setOriginalPrice(
      detail.originalPrice ? String(detail.originalPrice) : "",
    );
    setDescription(detail.description);
    setEdition(detail.edition ?? "");
    setYoutubeUrl(
      detail.youtubeVideoId
        ? `https://www.youtube.com/watch?v=${detail.youtubeVideoId}`
        : "",
    );
    setGender(detail.gender ?? "");
    setSwapWanted(detail.swapWanted ?? "");
    setBundleText((detail.bundleItems ?? []).join("\n"));
    setPhotos(
      detail.images.map((img) => ({
        url: img.url,
        source:
          img.source === "DRIVE" || img.source === "drive"
            ? ("drive" as const)
            : ("upload" as const),
      })),
    );
  }, [detail]);

  const moduleKey = detail
    ? (moduleMetaByEnum(detail.module)?.key ?? "books")
    : "books";
  const areaSlug = changeArea ? newAreaSlug : (detail?.areaSlug ?? "");

  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(
        `/api/listings/${encodeURIComponent(id)}/resubmit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            author,
            categoryKey: category,
            condition,
            price: Number(price) || 0,
            originalPrice: originalPrice ? Number(originalPrice) : undefined,
            description,
            edition: edition || undefined,
            areaSlug,
            youtubeUrl,
            gender: gender || undefined,
            swapWanted: swapWanted || undefined,
            bundleItems: bundleText
              .split("\n")
              .map((v) => v.trim())
              .filter(Boolean),
            images: photos,
            confirmEditReview: true,
          }),
        },
      );
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) throw new Error(data?.error ?? "failed");
      return data;
    },
    onSuccess: () => {
      trackEvent("post_resubmitted", { module: moduleKey });
      toast.success(
        x(
          "আবার পাঠানো হয়েছে। পর্যালোচনার পর জানানো হবে।",
          "Resubmitted. You will be notified after review.",
        ),
      );
      void queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["listings", id] });
      router.push("/my-listings?tab=review");
    },
    onError: (e) =>
      setError(
        e.message ||
          x("পাঠানো যায়নি। আবার চেষ্টা করুন।", "Could not resubmit. Try again."),
      ),
  });

  if (isPending) {
    return (
      <div className="container py-6">
        <SkeletonForm
          fields={5}
          label={x("লিস্টিং লোড হচ্ছে", "Loading listing")}
        />
      </div>
    );
  }

  if (!detail || !detail.isOwn || (detail.status !== "rejected" && detail.status !== "active")) {
    return (
      <div className="container py-16 grid place-items-center min-h-[50vh]">
        <div className="grid gap-3 justify-items-center text-center">
          <h1 className="font-serif font-bold text-[22px]">
            {x("এই লিস্টিং আবার পাঠানো যাবে না", "This listing cannot be resubmitted")}
          </h1>
          <p className="text-[14px] text-muted">
            {x(
              "শুধু নিজের প্রত্যাখ্যাত বা সক্রিয় লিস্টিং সম্পাদনা করা যায়।",
              "Only your own rejected or active listing can be edited.",
            )}
          </p>
          <Btn onClick={() => router.push("/my-listings")}>
            {x("আমার লিস্টিংয়ে যান", "Go to My Listings")}
          </Btn>
        </div>
      </div>
    );
  }

  const valid =
    title.trim() &&
    description.trim() &&
    areaSlug &&
    (moduleKey === "giveaway" || Number(price) > 0) &&
    (moduleKey !== "books" || author.trim());

  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
          {detail.status === "active"
            ? x("লিস্টিং সম্পাদনা করুন", "Edit listing")
            : x("ঠিক করে আবার পাঠান", "Fix and resubmit")}
        </h1>
        {detail.status === "active" && editReview ? (
          <Banner t="warn" icon="TriangleAlert" title={x("সম্পাদনায় আবার পর্যালোচনা হবে", "Editing goes back under review")}>
            {x(
              "সেভ করলে লিস্টিংটি public থেকে লুকিয়ে আবার পর্যালোচনায় যাবে। অ্যাডমিন অনুমোদন করলে তবেই আবার দেখা যাবে।",
              "Saving hides the listing from the public and sends it back under review. It shows again only after admin approval.",
            )}
          </Banner>
        ) : detail.status === "active" ? null : (
          <Banner
            t="bad"
            icon="CircleAlert"
            title={x("লিস্টিংটি অনুমোদিত হয়নি", "Listing was not approved")}
          >
            {detail.reviewNote
              ? x(`কারণ: ${detail.reviewNote}`, `Reason: ${detail.reviewNote}`)
              : x(
                  "কারণ জানানো হয়নি। তথ্য ঠিক করে আবার পাঠান।",
                  "No reason was given. Fix the details and resubmit.",
                )}
          </Banner>
        )}
        <p className="text-[13px] text-muted">
          {x(
            "একই লিস্টিং আবার পর্যালোচনায় যাবে। নতুন পোস্টের সাপ্তাহিক সীমা থেকে কাটা হবে না।",
            "The same listing goes back to review. It does not use a new weekly post slot.",
          )}
        </p>

        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <div className="bg-surface border border-line rounded-lg p-4 grid gap-4">
            <PhotoStep
              photos={photos}
              onPhotos={setPhotos}
              uploading={uploading}
              setUploading={setUploading}
              uploadError={uploadError}
              setUploadError={setUploadError}
            />
            <Field label={`${x("ভিডিও লিংক (ঐচ্ছিক)", "Video link (optional)")} · ${counter(youtubeUrl, LISTING_URL_LIMIT)}`}>
              <input
                value={youtubeUrl}
                maxLength={LISTING_URL_LIMIT}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className={inputCls}
              />
            </Field>
          </div>

          <div className="bg-surface border border-line rounded-lg p-4 grid gap-4">
            <Field label={`${x("শিরোনাম", "Title")} · ${counter(title, LISTING_TITLE_LIMIT)}`}>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={LISTING_TITLE_LIMIT}
                className={inputCls}
              />
            </Field>
            {moduleKey === "books" && (
              <Field label={`${x("লেখক", "Author")} · ${counter(author, LISTING_AUTHOR_LIMIT)}`}>
                <input
                  value={author}
                  maxLength={LISTING_AUTHOR_LIMIT}
                  onChange={(e) => setAuthor(e.target.value)}
                  className={inputCls}
                />
              </Field>
            )}
            <Field label={x("ক্যাটাগরি", "Category")}>
              <NativeSelect
                value={category}
                onChange={setCategory}
                options={(Array.isArray(categories) ? categories : []).map((c) => ({
                  value: c.key,
                  label: lang === "bn" ? c.labelBn : c.labelEn,
                }))}
                placeholder={x("ক্যাটাগরি বেছে নিন", "Choose category")}
                ariaLabel={x("ক্যাটাগরি", "Category")}
              />
            </Field>
            <Field label={x("অবস্থা", "Condition")}>
              <NativeSelect
                value={condition}
                onChange={setCondition}
                options={[
                  { value: "NEW", label: x("নতুন", "New") },
                  { value: "GOOD", label: x("ভালো", "Good") },
                  { value: "FAIR", label: x("চলনসই", "Fair") },
                ]}
                ariaLabel={x("অবস্থা", "Condition")}
              />
            </Field>
            {moduleKey === "books" && (
              <Field label={`${x("সংস্করণ (ঐচ্ছিক)", "Edition (optional)")} · ${counter(edition, LISTING_EDITION_LIMIT)}`}>
                <input
                  value={edition}
                  maxLength={LISTING_EDITION_LIMIT}
                  onChange={(e) => setEdition(e.target.value)}
                  className={inputCls}
                />
              </Field>
            )}
            {moduleKey === "mess_seats" && (
              <Field label={x("কার জন্য", "For whom")}>
                <NativeSelect
                  value={gender}
                  onChange={setGender}
                  options={[
                    { value: "MALE", label: x("ছেলেদের", "Male") },
                    { value: "FEMALE", label: x("মেয়েদের", "Female") },
                  ]}
                  placeholder={x("বেছে নিন", "Choose")}
                  ariaLabel={x("কার জন্য", "For whom")}
                />
              </Field>
            )}
            {moduleKey === "book_swap" && (
              <Field label={`${x("বদলে কোন বই চান", "Book wanted in exchange")} · ${counter(swapWanted, LISTING_SWAP_WANTED_LIMIT)}`}>
                <input
                  value={swapWanted}
                  maxLength={LISTING_SWAP_WANTED_LIMIT}
                  onChange={(e) => setSwapWanted(e.target.value)}
                  className={inputCls}
                />
              </Field>
            )}
            {moduleKey === "mess_leaving_bundle" && (
              <Field label={`${x("জিনিসের তালিকা (প্রতি লাইনে একটি)", "Items (one per line)")} · ${counter(bundleText, LISTING_BUNDLE_TEXT_LIMIT)}`} hint={x(`সর্বোচ্চ ${num(20, lang)}টি জিনিস`, "At most 20 items")}>
                <textarea
                  value={bundleText}
                  maxLength={LISTING_BUNDLE_TEXT_LIMIT}
                  onChange={(e) => setBundleText(e.target.value)}
                  rows={4}
                  className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
                />
              </Field>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={
                  moduleKey === "mess_seats"
                    ? x("মাসিক ভাড়া (টাকা)", "Monthly rent (BDT)")
                    : x("দাম (টাকা)", "Price (BDT)")
                }
              >
                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                  inputMode="numeric"
                  className={inputCls}
                />
              </Field>
              <Field label={x("আসল দাম (ঐচ্ছিক)", "Original price (optional)")} hint={x(`সর্বোচ্চ ${num(LISTING_PRICE_MAX_BDT, lang)} টাকা`, `Maximum ${LISTING_PRICE_MAX_BDT} BDT`)}>
                <input
                  value={originalPrice}
                  onChange={(e) =>
                    setOriginalPrice(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                  }
                  inputMode="numeric"
                  className={inputCls}
                />
              </Field>
            </div>
            <Field
              label={`${x("বিবরণ", "Description")} · ${counter(description, LISTING_DESCRIPTION_LIMIT)}`}
              hint={x(
                "বিবরণে ফোন নম্বর বা ঠিকানা দেওয়া যাবে না।",
                "No phone number or address in the description.",
              )}
            >
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, LISTING_DESCRIPTION_LIMIT))}
                rows={5}
                className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
              />
            </Field>
          </div>
        </div>

        <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <b>{x("এলাকা", "Area")}</b>
              <p className="text-[13px] text-muted">
                {x(
                  `এখনকার এলাকা: ${locationPair(detail, true)[0]}`,
                  `Current area: ${locationPair(detail, true)[1]}`,
                )}
              </p>
            </div>
            <span className="flex items-center gap-2 text-[13px]">
              {x("এলাকা বদলান", "Change area")}
              <Switch on={changeArea} onChange={setChangeArea} />
            </span>
          </div>
          {changeArea && <CascadeLocation onAreaChange={setNewAreaSlug} />}
        </div>

        {error && <p className="text-[13px] text-bad">{error}</p>}
        {!valid && (
          <p className="text-[13px] text-muted">
            {x(
              "শিরোনাম, বিবরণ, দাম ও এলাকা ঠিক থাকলে আবার পাঠানো যাবে।",
              "Title, description, price and area are needed to resubmit.",
            )}
          </p>
        )}
        <div className="flex gap-2 flex-wrap">
          <Btn
            size="lg"
            st={!valid || uploading || submitMutation.isPending ? "disabled" : "default"}
            onClick={() => {
              if (!valid || uploading || submitMutation.isPending) return;
              setError("");
              if (detail.status === "active" && editReview) setConfirmEdit(true);
              else submitMutation.mutate();
            }}
          >
            {submitMutation.isPending
              ? x("পাঠানো হচ্ছে…", "Sending…")
              : detail.status === "active" && editReview
                ? x("সেভ করে পর্যালোচনায় পাঠান", "Save and send for review")
                : detail.status === "active"
                  ? x("সেভ করুন", "Save")
                : x("ঠিক করে আবার পাঠান", "Fix and resubmit")}
          </Btn>
          <Btn
            size="lg"
            v="secondary"
            onClick={() => router.push("/my-listings?tab=review")}
          >
            {x("ফিরে যান", "Back")}
          </Btn>
        </div>
        {confirmEdit && (
          <Modal
          overlay
            title={x("লিস্টিং আবার পর্যালোচনায় যাবে", "Listing goes back under review")}
            onClose={() => setConfirmEdit(false)}
            foot={
              <span className="flex gap-2 flex-wrap">
                <Btn v="secondary" onClick={() => setConfirmEdit(false)}>
                  {x("ক্যানসেল", "Cancel")}
                </Btn>
                <Btn
                  st={submitMutation.isPending ? "disabled" : "default"}
                  onClick={() => { setConfirmEdit(false); submitMutation.mutate(); }}
                >
                  {x("বুঝেছি, সেভ করুন", "I understand, save")}
                </Btn>
              </span>
            }
          >
            <p className="text-[14.5px] leading-relaxed">
              {x(
                "সেভ করার পর লিস্টিংটি public এ আর দেখা যাবে না, অ্যাডমিন আবার অনুমোদন করলে তবেই ফিরবে। চলমান প্রস্তাবগুলো থেকে যাবে।",
                "After saving, the listing will not show publicly until an admin approves it again. Existing proposals stay.",
              )}
            </p>
          </Modal>
        )}
      </div>
    </div>
  );
}
