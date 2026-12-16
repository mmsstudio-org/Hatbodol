// HatBodol — post flow (5 steps), wired to the real database.
// Creates a Listing in REVIEW (trusted users go live at once).
// Photos are optional: no photo means a generated cover from the
// title. The weekly post limit is enforced server-side and shown here.

"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useModules } from "@/lib/modules-client";
import Link from "next/link";
import { useT2, type Bi } from "@/lib/i18n";
import {
  Btn,
  Chip,
  ListingCard,
  SkeletonBlock,
  SkeletonForm,
  SkeletonChips,
  SkeletonInline,
  SkeletonText,
  type Listing,
} from "@/components/ui";
import { numBn } from "@/app/(shop)/listings/_components/shared";
import StepperHeader from "./StepperHeader";
import PhotoStep, { type PostPhoto } from "./PhotoStep";
import DetailsStep, { type Cond } from "./DetailsStep";
import PriceStep from "./PriceStep";
import LocationStep from "./LocationStep";
import ReviewStep from "./ReviewStep";
import PostDone from "./PostDone";
import {
  LISTING_MODULE_KEYS,
  MODULE_META,
} from "@/lib/modules-client-meta";
import { trackEvent } from "@/lib/analytics";
import { withPerformanceTrace } from "@/lib/performance";

interface CategoryOpt {
  key: string;
  labelBn: string;
  labelEn: string;
}

interface ModuleOpt {
  key: string;
  labelBn: string;
  labelEn: string;
  isEnabled: boolean;
}

export default function PostFlow() {
  const x = useT2();
  const { data: session, status } = useSession();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [photos, setPhotos] = useState<PostPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // Phase 4: which module this post belongs to (flag key, "books"
  // by default). Only LISTING modules whose flag is ON are offered.
  // Tutors is not a listing module (own profile/guardian flow), so
  // its flag must never appear here even when switched on.
  const [moduleKey, setModuleKey] = useState("books");
  const allModules = useModules();
  const modules: ModuleOpt[] = (allModules ?? []).filter(
    (m) => m.isEnabled && LISTING_MODULE_KEYS.has(m.key),
  );
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "">("");
  const [swapWanted, setSwapWanted] = useState("");
  const [bundleText, setBundleText] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const {
    data: categoriesData,
    isPending: categoriesLoading,
    isError: categoriesError,
    refetch: refetchCategories,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      apiGet<{ categories: CategoryOpt[] }>("/api/categories").then(
        (d) => (Array.isArray(d?.categories) ? d.categories : []),
      ),
  });
  const categories = Array.isArray(categoriesData) ? categoriesData : [];
  // No prefill: the select shows its placeholder until the user
  // chooses, so a wrong category is never submitted by default.
  const { data: areasData } = useQuery({
    queryKey: ["areas"],
    queryFn: () =>
      apiGet<{
        areas: { slug: string; nameBn: string; nameEn: string }[];
      }>("/api/areas").then((d) => (Array.isArray(d?.areas) ? d.areas : [])),
  });
  const { data: profileData, isPending: profileLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: () =>
      apiGet<{
        weeklyPosts?: { used: number; limit: number; left: number };
        user?: { phoneVerified?: boolean };
      }>("/api/profile").catch(() => null),
  });
  const postsLeft = profileData?.weeklyPosts ?? null;
  const { data: phoneStatus, isPending: phoneLoading } = useQuery({
    queryKey: ["profile", "phone"],
    queryFn: () =>
      apiGet<{
        verified: boolean;
        verificationRequired: boolean;
        otpAvailable: boolean;
      }>("/api/profile/phone").catch(() => null),
  });
  const { data: uploadLimits, isPending: uploadLimitsLoading } = useQuery({
    queryKey: ["upload-limits"],
    queryFn: () =>
      apiGet<{ driveEnabled?: boolean }>("/api/uploads/limits").catch(
        () => null,
      ),
  });
  const phoneGateBlocked = Boolean(
    phoneStatus?.verificationRequired && !phoneStatus.verified,
  );
  const [edition, setEdition] = useState("");
  const [cond, setCond] = useState<Cond>("good");
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState("");
  const [original, setOriginal] = useState("");
  const [areaSlug, setAreaSlug] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const steps: Bi[] = [
    ["ছবি", "Photos"],
    ["বিবরণ", "Details"],
    ["দাম", "Price"],
    ["এলাকা", "Location"],
    ["পর্যালোচনা", "Review"],
  ];

  const priceN = Number(price) || 0;
  const originalN = Number(original) || 0;
  const cat = categories.find((c) => c.key === category);

  const phoneDetected = /\d{5,}/.test(desc.replace(/[০-৯]+/g, ""));

  const selectedArea = (Array.isArray(areasData) ? areasData : []).find((a) => a.slug === areaSlug);
  const areaLabel: [string, string] = selectedArea
    ? [selectedArea.nameBn, selectedArea.nameEn]
    : [areaSlug, areaSlug];

  const preview: Listing = {
    id: "preview",
    module: moduleKey,
    t:
      title ||
      (moduleKey === "books"
        ? x("বইয়ের নাম", "Book title")
        : x("শিরোনাম", "Title")),
    a: moduleKey === "books" ? author || x("লেখক", "Author") : "",
    cat: cat ? [cat.labelBn, cat.labelEn] : ["", ""],
    c: cond,
    p: priceN,
    o: originalN || undefined,
    area: [areaLabel[0] || x("এলাকা", "Area"), areaLabel[1] || "Area"],
    ago: ["এখনই", "Just now"],
    i: 0,
    coverUrl: photos[0]?.url ?? null,
    status: "review",
    desc: [desc, desc],
    edition: [edition, edition],
    sellerName: ["", ""],
    sellerDeals: 0,
    sellerPhoneVerified: Boolean(profileData?.user?.phoneVerified),
  };

  const stepValid = () => {
    if (step === 2) {
      if (!title.trim() || !desc.trim() || phoneDetected) return false;
      // Books need author + category; other modules do not.
      if (moduleKey === "books") {
        if (!author.trim() || !category) return false;
      }
      if (moduleKey === "mess_seats" && !gender) return false;
      if (moduleKey === "book_swap" && !swapWanted.trim()) return false;
      if (
        moduleKey === "mess_leaving_bundle" &&
        bundleText.split("\n").map((v) => v.trim()).filter(Boolean).length === 0
      ) {
        return false;
      }
      return true;
    }
    if (step === 3) return moduleKey === "giveaway" || priceN > 0;
    if (step === 4) return Boolean(areaSlug);
    if (step === 5) return agreed;
    return true;
  };

  const submitMutation = useMutation({
    mutationFn: () =>
      withPerformanceTrace("post_create", () =>
        apiSend("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          module: moduleKey,
          title: title.trim(),
          author: author.trim() || undefined,
          categoryKey: moduleKey === "books" ? category : undefined,
          edition: edition.trim() || undefined,
          condition: cond === "new" ? "NEW" : cond === "fair" ? "FAIR" : "GOOD",
          price: moduleKey === "giveaway" ? 0 : priceN,
          originalPrice: originalN || undefined,
          description: desc.trim(),
          areaSlug,
          youtubeUrl: youtubeUrl.trim() || undefined,
          gender: gender || undefined,
          swapWanted: swapWanted.trim() || undefined,
          bundleItems: bundleText
            .split("\n")
            .map((v) => v.trim())
            .filter(Boolean),
          images: photos.map((p) => ({
            url: p.url,
            source: p.source,
            storageKey: p.storageKey,
            providerId: p.providerId,
            sizeBytes: p.sizeBytes,
            width: p.width,
            height: p.height,
          })),
        }),
        }),
      ),
    onSuccess: () => {
      trackEvent("post_created", {
        module: moduleKey,
        category: moduleKey === "books" ? category : "general",
        area_slug: areaSlug,
        price: moduleKey === "giveaway" ? 0 : priceN,
        value: moduleKey === "giveaway" ? 0 : priceN,
        currency: "BDT",
        has_photo: photos.length > 0,
        photo_count: photos.length,
        has_video: Boolean(youtubeUrl.trim()),
        condition: cond,
      });
      setDone(true);
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
      void queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => {
      setSubmitError(
        e.message || x("পোস্ট জমা হয়নি", "Post could not be submitted"),
      );
    },
  });
  const submitting = submitMutation.isPending;

  const submit = () => {
    if (!session?.user?.id) return;
    setSubmitError(null);
    submitMutation.mutate();
  };

  if (done) {
    return <PostDone />;
  }

  // While the session check runs, show a skeleton: a guest must
  // never see the post form flash before the sign-in state.
  if (status === "loading") {
    return (
      <div className="container py-4 md:py-6">
        <SkeletonForm
          fields={5}
          label={x("পোস্ট ফর্ম লোড হচ্ছে", "Loading post form")}
        />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="container py-16">
        <div className="grid gap-4 justify-items-center text-center">
          <h1 className="font-serif font-bold text-[22px]">
            {x("পোস্ট করতে সাইন ইন করুন", "Sign in to post a book")}
          </h1>
          <Link
            href="/login?next=%2Fpost"
            className="inline-flex items-center h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
          >
            {x("সাইন ইন", "Sign in")}
          </Link>
        </div>
      </div>
    );
  }

  const form = (
    <div className="grid gap-4">
      {step === 1 && (
        <PhotoStep
          photos={photos}
          onPhotos={setPhotos}
          uploading={uploading}
          setUploading={setUploading}
          uploadError={uploadError}
          setUploadError={setUploadError}
          driveEnabled={uploadLimits?.driveEnabled ?? true}
          driveLoading={uploadLimitsLoading}
        />
      )}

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
          categories={categories}
          categoriesLoading={categoriesLoading}
          categoriesError={categoriesError}
          onRetryCategories={() => void refetchCategories()}
          moduleKey={moduleKey}
          gender={gender}
          setGender={setGender}
          swapWanted={swapWanted}
          setSwapWanted={setSwapWanted}
          bundleText={bundleText}
          setBundleText={setBundleText}
        />
      )}

      {step === 3 && (
        <PriceStep
          price={price}
          setPrice={setPrice}
          original={original}
          setOriginal={setOriginal}
          isFree={moduleKey === "giveaway"}
          priceLabel={
            moduleKey === "mess_seats"
              ? x("মাসিক ভাড়া (টাকা)", "Monthly rent (BDT)")
              : undefined
          }
        />
      )}

      {step === 4 && (
        <LocationStep onAreaChange={setAreaSlug} areaSlug={areaSlug} areaLabel={areaLabel[0] ? x(areaLabel[0], areaLabel[1]) : undefined} />
      )}

      {step === 5 && (
        <ReviewStep
          preview={preview}
          youtubeUrl={youtubeUrl}
          setYoutubeUrl={setYoutubeUrl}
          areaLabel={areaLabel[0] ? x(areaLabel[0], areaLabel[1]) : ""}
          agreed={agreed}
          setAgreed={setAgreed}
        />
      )}

      {submitError && <p className="text-[13px] text-bad">{submitError}</p>}
    </div>
  );

  return (
    <div className="container py-4 md:py-6">
      <div>
        <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-4">
          {x("পোস্ট করুন", "Post a book")}
        </h1>
        {profileLoading && session?.user?.id ? (
          <p
            className="mb-4"
            aria-busy="true"
            aria-label={x("সাপ্তাহিক পোস্টের হিসাব লোড হচ্ছে", "Loading weekly post limit")}
          >
            <SkeletonInline className="h-4 w-52" />
          </p>
        ) : postsLeft !== null && (
          <p className="text-[13px] text-muted mb-4">
            {x("এই সপ্তাহে", "This week")}{" "}
            {numBn(postsLeft.left)}/{numBn(postsLeft.limit)}{" "}
            {x("টি পোস্ট বাকি", "posts left")}
          </p>
        )}

        {phoneLoading && session?.user?.id && (
          <div
            className="mb-4 grid gap-3 rounded-lg border border-line bg-surface px-4 py-3"
            aria-busy="true"
            aria-label={x("ফোন যাচাইয়ের অবস্থা লোড হচ্ছে", "Loading phone verification status")}
          >
            <SkeletonText lines={2} />
            <SkeletonBlock className="h-10 w-36 rounded-md" />
          </div>
        )}

        {phoneGateBlocked && (
          <div className="mb-4 rounded-lg bg-warn-s border border-warn-b text-ink px-4 py-3 grid gap-2">
            <p className="text-[14px] leading-relaxed">
              {phoneStatus?.otpAvailable
                ? x(
                    "পোস্ট করতে আগে ফোন নম্বর যাচাই করতে হবে। সেটিংসে গিয়ে SMS কোড দিয়ে যাচাই করুন, তারপর পোস্ট করুন।",
                    "Verify your phone number before posting. Go to Settings and verify with an SMS code, then post.",
                  )
                : x(
                    "পোস্ট করতে আগে ফোন নম্বর যাচাই করতে হবে। সেটিংসে ফোন নম্বর যোগ করুন, প্রশাসক যাচাই করলে পোস্ট করা যাবে।",
                    "Verify your phone number before posting. Add your number in Settings; posting opens once an admin verifies it.",
                  )}
            </p>
            <Link
              href="/profile#settings-phone"
              className="inline-flex w-fit items-center h-10 px-4 rounded-[6px] bg-accent text-accent-c font-semibold text-[14px]"
            >
              {x("ফোন যাচাই করুন", "Verify phone")}
            </Link>
          </div>
        )}

        <StepperHeader steps={steps} step={step} />

        {allModules === null ? (
          <div className="mt-4 mb-2">
            <div className="text-[13px] font-medium mb-1">
              {x("কী পোস্ট করছেন?", "What are you posting?")}
            </div>
            <SkeletonChips
              count={5}
              label={x("তালিকা লোড হচ্ছে", "Loading options")}
            />
          </div>
        ) : modules.length > 1 && (
          <div className="mt-4 mb-2">
            <div className="text-[13px] font-medium mb-1">
              {x("কী পোস্ট করছেন?", "What are you posting?")}
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {modules.map((m) => {
                const meta = MODULE_META.find((v) => v.key === m.key);
                return (
                  <Chip
                    key={m.key}
                    on={moduleKey === m.key}
                    onClick={() => setModuleKey(m.key)}
                  >
                    {x(meta?.labelBn ?? m.labelBn, meta?.labelEn ?? m.labelEn)}
                  </Chip>
                );
              })}
            </div>
          </div>
        )}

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
          <Btn
            full
            st={
              !stepValid() || submitting || uploading || phoneGateBlocked
                ? "disabled"
                : "default"
            }
            onClick={() => {
              if (!stepValid() || submitting || uploading || phoneGateBlocked)
                return;
              if (step < 5) setStep(step + 1);
              else submit();
            }}
          >
            {step === 5
              ? submitting
                ? x("জমা হচ্ছে", "Submitting")
                : x("জমা দিন", "Submit")
              : x("পরের ধাপ", "Next")}
          </Btn>
        </div>
      </div>
    </div>
  );
}
