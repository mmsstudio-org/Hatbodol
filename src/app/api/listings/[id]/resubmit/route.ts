// HatBodol — fix and resubmit a rejected listing.
// POST /api/listings/[id]/resubmit — owner only, REJECTED only.
// Same validation as post creation (title, price, module rules,
// phone-verification posting gate, enabled area, no phone number
// in the description), but resubmitting does NOT consume a new
// weekly post slot: it is the same listing, same id and slug.
// Status returns to REVIEW (even for trusted sellers, an admin
// rejected it once), the rejection reason is archived in the
// audit log and cleared, resubmitCount goes up for the admin
// badge, and the Telegram review message is sent again.

import { guardJsonMutation } from "@/lib/request-guard";
import {
  LISTING_AUTHOR_LIMIT,
  LISTING_BUNDLE_ITEM_LIMIT,
  LISTING_BUNDLE_MAX_ITEMS,
  LISTING_DESCRIPTION_LIMIT,
  LISTING_EDITION_LIMIT,
  LISTING_MAX_PHOTOS,
  LISTING_PRICE_MAX_BDT,
  LISTING_SWAP_WANTED_LIMIT,
  LISTING_TITLE_LIMIT,
  LISTING_URL_LIMIT,
} from "@/lib/listing-limits";
import { after } from "next/server";
import { auth } from "@/auth";
import { Prisma } from "@prisma/client";
import db from "@/lib/db";
import { isEffectivelyEnabled, listAddressNodes } from "@/lib/addresses";
import { driveDirectUrl, youtubeVideoId } from "@/lib/media";
import { notifyListingForReview } from "@/lib/telegram";
import { getSetting, isPhoneVerificationRequired, toBool } from "@/lib/site-settings";
import { getUploadLimits } from "@/lib/storage-providers";
import { markStoredFilesAttached, ownedStoredFile } from "@/lib/storage";
import { isModuleEnabled, moduleMetaByEnum } from "@/lib/modules";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) return err("Unauthorized", 401);
  const userId = session.user.id;
  const { id } = await props.params;

  const existing = (await db.listing.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      sellerId: true,
      status: true,
      module: true,
      reviewNote: true,
      resubmitCount: true,
    },
  })) as {
    id: string;
    slug: string;
    sellerId: string;
    status: string;
    module: string;
    reviewNote: string | null;
    resubmitCount: number;
  } | null;
  if (!existing) return err("Listing not found", 404);
  if (existing.sellerId !== userId) return err("Forbidden", 403);
  if (existing.status !== "REJECTED" && existing.status !== "ACTIVE") {
    return err("Only a rejected or active listing can be edited", 409);
  }
  const meta = moduleMetaByEnum(existing.module);
  const moduleKey = meta?.key ?? "books";
  if (!(await isModuleEnabled(moduleKey))) {
    return err("This section is not live yet", 403);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const editReview = toBool(
    await getSetting<unknown>("TECHNICAL", "listing_edit_requires_review", true),
  );
  const goesToReview = existing.status === "REJECTED" || editReview;
  if (existing.status === "ACTIVE" && editReview && body.confirmEditReview !== true) {
    return Response.json(
      {
        error: "সম্পাদনায় বিজ্ঞাপন আবার পর্যালোচনায় যাবে / Editing sends the listing back under review",
        code: "edit_review_confirm",
      },
      { status: 409 },
    );
  }
  if (existing.status === "ACTIVE") {
    const reserved = await db.proposal.count({
      where: { listingId: id, status: { in: ["ACCEPTED", "RESERVED"] as never } },
    });
    if (reserved > 0)
      return err("Reserved listing cannot be edited until the deal is released or completed", 409);
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const author = typeof body.author === "string" ? body.author.trim() : "";
  const categoryKey =
    typeof body.categoryKey === "string" ? body.categoryKey : "";
  const areaSlug = typeof body.areaSlug === "string" ? body.areaSlug : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const price = Number(body.price);
  const originalPrice =
    body.originalPrice === undefined || body.originalPrice === null
      ? undefined
      : Number(body.originalPrice);
  const genderRaw = typeof body.gender === "string" ? body.gender : "";
  const gender =
    genderRaw === "MALE" || genderRaw === "FEMALE" ? genderRaw : null;
  const swapWanted =
    typeof body.swapWanted === "string" && body.swapWanted.trim()
      ? body.swapWanted.trim()
      : "";
  const bundleItems = (Array.isArray(body.bundleItems) ? body.bundleItems : [])
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter(Boolean);
  const edition =
    typeof body.edition === "string" && body.edition.trim()
      ? body.edition.trim()
      : undefined;
  const conditionRaw =
    typeof body.condition === "string" ? body.condition : "GOOD";
  const condition =
    conditionRaw === "NEW" || conditionRaw === "GOOD" || conditionRaw === "FAIR"
      ? conditionRaw
      : null;
  const youtubeRaw =
    typeof body.youtubeUrl === "string" ? body.youtubeUrl : "";
  const imagesRaw = Array.isArray(body.images) ? body.images : null;

  if (!title) return err("Title is required", 400);
  if (title.length > LISTING_TITLE_LIMIT)
    return err(`Title must be at most ${LISTING_TITLE_LIMIT} characters`, 400);
  if (author.length > LISTING_AUTHOR_LIMIT)
    return err(`Author must be at most ${LISTING_AUTHOR_LIMIT} characters`, 400);
  if (moduleKey === "books" && !author) return err("Author is required", 400);
  if (!condition) return err("Invalid condition", 400);
  const effectivePrice = moduleKey === "giveaway" ? 0 : price;
  if (
    !Number.isFinite(effectivePrice) ||
    effectivePrice < 0 ||
    effectivePrice > LISTING_PRICE_MAX_BDT
  ) {
    return err("Invalid price", 400);
  }
  if (moduleKey !== "giveaway" && effectivePrice <= 0) {
    return err("Price is required", 400);
  }
  if (moduleKey === "mess_seats" && !gender) {
    return err("Gender tag is required for a mess seat", 400);
  }
  if (await isPhoneVerificationRequired()) {
    const seller = await db.user.findUnique({
      where: { id: userId },
      select: { phoneVerifiedAt: true },
    });
    if (!(seller as { phoneVerifiedAt: Date | null } | null)?.phoneVerifiedAt) {
      return err(
        "পোস্ট করতে আগে ফোন নম্বর যাচাই করুন। সেটিংস থেকে SMS কোড দিয়ে যাচাই করা যাবে। / Verify your phone number before posting. You can verify with an SMS code from Settings.",
        403,
      );
    }
  }
  if (moduleKey === "book_swap" && !swapWanted) {
    return err("Tell which book you want in exchange", 400);
  }
  if (moduleKey === "mess_leaving_bundle" && bundleItems.length === 0) {
    return err("List the items in the bundle", 400);
  }
  if (
    originalPrice !== undefined &&
    (!Number.isFinite(originalPrice) ||
      originalPrice < 0 ||
      originalPrice > LISTING_PRICE_MAX_BDT)
  ) {
    return err("Invalid original price", 400);
  }
  if (edition && edition.length > LISTING_EDITION_LIMIT)
    return err(`Edition must be at most ${LISTING_EDITION_LIMIT} characters`, 400);
  if (swapWanted.length > LISTING_SWAP_WANTED_LIMIT)
    return err(`Wanted book must be at most ${LISTING_SWAP_WANTED_LIMIT} characters`, 400);
  if (bundleItems.length > LISTING_BUNDLE_MAX_ITEMS)
    return err(`Bundle can have at most ${LISTING_BUNDLE_MAX_ITEMS} items`, 400);
  if (bundleItems.some((v) => v.length > LISTING_BUNDLE_ITEM_LIMIT))
    return err(`Each bundle item must be at most ${LISTING_BUNDLE_ITEM_LIMIT} characters`, 400);
  if (youtubeRaw.trim().length > LISTING_URL_LIMIT)
    return err(`Video link must be at most ${LISTING_URL_LIMIT} characters`, 400);
  if (!description) return err("Description is required", 400);
  if (description.length > LISTING_DESCRIPTION_LIMIT)
    return err(
      `Description must be at most ${LISTING_DESCRIPTION_LIMIT} characters`,
      400,
    );
  if (/\d{5,}/.test(description.replace(/[০-৯]+/g, ""))) {
    return err("Description must not contain a phone number", 400);
  }
  if (!areaSlug) return err("Area is required", 400);
  const area = await db.addressNode.findUnique({ where: { slug: areaSlug } });
  if (!area || (area as { level: string }).level !== "AREA") {
    return err("Unknown area", 400);
  }
  if (
    !(await isEffectivelyEnabled(
      (area as { id: string }).id,
      await listAddressNodes(),
    ))
  ) {
    return err("Area is not available", 400);
  }
  const category = await db.category.findUnique({
    where: { key: categoryKey || "general" },
  });
  if (!category) return err("Unknown category", 400);

  let youtubeVideoIdValue: string | null = null;
  if (youtubeRaw.trim()) {
    const vid = youtubeVideoId(youtubeRaw);
    if (!vid) return err("Invalid YouTube link", 400);
    youtubeVideoIdValue = vid;
  }

  // Images: omitted means keep the existing photos; a provided
  // list replaces them (same rules as post creation).
  const uploadLimits = await getUploadLimits();
  const images: {
    url: string;
    source: "UPLOAD" | "DRIVE";
    storageKey?: string;
    providerId?: string;
    sizeBytes?: number;
    width?: number;
    height?: number;
  }[] | null =
    imagesRaw === null
      ? null
      : [];
  if (images) {
    if ((imagesRaw ?? []).length > LISTING_MAX_PHOTOS)
      return err(`At most ${LISTING_MAX_PHOTOS} photos`, 400);
    for (const raw of imagesRaw ?? []) {
      const img = raw as {
        url?: unknown;
        source?: unknown;
        storageKey?: unknown;
        providerId?: unknown;
        sizeBytes?: unknown;
        width?: unknown;
        height?: unknown;
      };
      if (typeof img.url !== "string" || !img.url) continue;
    if (img.url.length > LISTING_URL_LIMIT)
      return err(`Photo link must be at most ${LISTING_URL_LIMIT} characters`, 400);
      if (img.source === "drive" || img.source === "DRIVE") {
        if (!uploadLimits.driveEnabled) {
          return err(
            "Google Drive ছবির অপশন এখন বন্ধ আছে। ছবি আপলোড করে দিন। / The Google Drive image option is off. Please upload the photo instead.",
            400,
          );
        }
        const direct = driveDirectUrl(img.url);
        if (!direct) return err("Invalid Google Drive link", 400);
        images.push({ url: direct, source: "DRIVE" });
      } else {
        const owned =
          typeof img.storageKey === "string"
            ? await ownedStoredFile(img.storageKey, userId)
            : null;
        if (!owned) {
          return err("Photo upload not recognised. Please upload the photo again.", 400);
        }
        images.push({
          url: owned.url,
          source: "UPLOAD",
          storageKey: img.storageKey as string,
          providerId: owned.providerId,
          sizeBytes: owned.sizeBytes,
        });
      }
    }
  }

  await db.listing.update({
    where: { id: existing.id },
    data: {
      title,
      author: author || null,
      categoryId: (category as { id: string }).id,
      edition: edition ?? null,
      condition,
      price: effectivePrice,
      originalPrice: originalPrice || null,
      description,
      areaId: (area as { id: string }).id,
      youtubeVideoId: youtubeVideoIdValue,
      gender: (gender ?? null) as never,
      swapWanted: swapWanted || null,
      bundleItems: bundleItems.length > 0 ? bundleItems : Prisma.JsonNull,
      status: goesToReview ? "REVIEW" : "ACTIVE",
      reviewNote: null,
      resubmitCount: goesToReview ? { increment: 1 } : existing.resubmitCount,
      publishedAt: goesToReview ? null : undefined,
    },
  });
  if (images) {
    await db.listingImage.deleteMany({ where: { listingId: existing.id } });
    for (const [i, img] of images.entries()) {
      await db.listingImage.create({
        data: {
          listingId: existing.id,
          url: img.url,
          source: img.source,
          storageKey: img.storageKey ?? null,
          storageProvider: img.source === "DRIVE" ? "drive" : null,
          storageProviderId:
            img.source === "DRIVE" ? null : (img.providerId ?? null),
          sizeBytes: img.source === "DRIVE" ? null : (img.sizeBytes ?? null),
          width: img.width ?? null,
          height: img.height ?? null,
          isCover: i === 0,
          sortOrder: i,
        },
      });
    }
  }
  // Orphan tracking: photos on the resubmitted listing (newly
  // uploaded or kept) are attached to it.
  const currentImages = (await db.listingImage.findMany({
    where: { listingId: existing.id },
    select: { url: true, source: true, storageKey: true },
  })) as { url: string; source: string; storageKey: string | null }[];
  await markStoredFilesAttached({
    keys: currentImages.map((img) => img.storageKey),
    urls: currentImages
      .filter((img) => img.source !== "DRIVE")
      .map((img) => img.url),
    attachedType: "Listing",
    attachedId: existing.id,
  });
  await db.auditLog.create({
    data: {
      actorId: userId,
      action: "listing.resubmit",
      entityType: "Listing",
      entityId: existing.id,
      details: {
        previousReviewNote: existing.reviewNote,
        resubmitCount: existing.resubmitCount + 1,
        module: existing.module,
      },
    },
  });
  if (goesToReview) {
    after(async () => {
      await notifyListingForReview(existing.id);
    });
  }
  return Response.json({
    ok: true,
    id: existing.id,
    slug: existing.slug,
    status: goesToReview ? "REVIEW" : "ACTIVE",
    resubmitCount: goesToReview ? existing.resubmitCount + 1 : existing.resubmitCount,
  });
}
