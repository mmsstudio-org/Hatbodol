// HatBodol — public listings feed + create.
// GET /api/listings?q=&category=&area=&page=&module= — public, ACTIVE
//   only, 8 per page. `area` accepts an area slug or id. `module`
//   is a ModuleFlag key (default "books"); a module whose flag is OFF
//   returns an empty feed, never its listings. When a module's scope
//   is SELECTED_AREAS, only its selected areas are listed. Reading
//   the request search params keeps the route dynamic (never
//   prerendered).
// POST /api/listings — signed in only. Weekly post limit, area must be
// effectively enabled, description must not contain a phone number.
// New listings start in REVIEW (trusted users go live at once, see
// createListing in src/lib/listings.ts). Phase 4: `module` selects
// the module (books by default); mess seats need a gender tag,
// giveaway forces price 0, book swap needs
// the wanted book, a mess-leaving bundle needs its item list.

import { guardJsonMutation } from "@/lib/request-guard";
import { after } from "next/server";
import { auth } from "@/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import db from "@/lib/db";
import { getPublicListings, createListing, type ListingFilters } from "@/lib/listings";
import { getPublicFeedCached } from "@/lib/public-data";
import { revalidateListings } from "@/lib/revalidate-public";
import { getWeeklyPostsLeft } from "@/lib/limits";
import { isEffectivelyEnabled, listAddressNodes } from "@/lib/addresses";
import { driveDirectUrl, youtubeVideoId } from "@/lib/media";
import { toListingCard } from "@/lib/shop";
import { parseSort } from "@/lib/listing-sort";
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
import { favoriteIdSet } from "@/lib/favorites";
import { notifyListingForReview } from "@/lib/telegram";
import { isPhoneVerificationRequired } from "@/lib/site-settings";
import { getUploadLimits } from "@/lib/storage-providers";
import { ownedStoredFile } from "@/lib/storage";
import {
  isModuleEnabled,
  moduleMetaByKey,
  moduleSelectedAreaIds,
} from "@/lib/modules";

const PER_PAGE = 8;

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(request: Request) {
  try {
    return await getListings(request);
  } catch (e) {
    // A transient database failure (for example Neon waking
    // from scale-to-zero) must answer JSON the client can show
    // with its retry state, never an HTML 500 page.
    console.error("GET /api/listings failed", e);
    return err(
      "তালিকা এখন লোড করা যাচ্ছে না, আবার চেষ্টা করুন / Listings could not load right now, please try again",
      500,
    );
  }
}

async function getListings(request: Request) {
  const sp = new URL(request.url).searchParams;
  const q = sp.get("q") ?? undefined;
  const category = sp.get("category") ?? undefined;
  const areaParam = sp.get("area") ?? undefined;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const moduleKey = sp.get("module") ?? "books";
  const meta = moduleMetaByKey(moduleKey);
  if (!meta) {
    return Response.json(
      {
        error:
          moduleKey === "tutors"
            ? "Tutors is not a listing module"
            : "Unknown listing module",
      },
      { status: 400 },
    );
  }
  // A module whose flag is OFF shows nothing, anywhere.
  if (!(await isModuleEnabled(moduleKey))) {
    return Response.json({ items: [], total: 0, page, perPage: PER_PAGE, totalPages: 0 });
  }
  const sort = parseSort(sp.get("sort"));
  const conditionRaw = sp.get("condition") ?? undefined;
  const condition =
    conditionRaw === "NEW" || conditionRaw === "GOOD" || conditionRaw === "FAIR"
      ? conditionRaw
      : undefined;
  const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;

  let areaId: string | undefined;
  if (areaParam && areaParam !== "all") {
    const node = await db.addressNode.findUnique({
      where: { slug: areaParam },
    });
    if (node) {
      areaId = (node as { id: string }).id;
    } else {
      // Maybe the caller passed a raw id.
      const byId = await db.addressNode.findUnique({
        where: { id: areaParam },
      });
      if (byId) areaId = (byId as { id: string }).id;
    }
  }

  // SELECTED_AREAS scope: only the module's picked areas are listed.
  // An empty pick means the module shows nowhere yet.
  const selectedAreas = await moduleSelectedAreaIds(moduleKey);
  if (selectedAreas !== null) {
    if (selectedAreas.length === 0) {
      return Response.json({ items: [], total: 0, page, perPage: PER_PAGE, totalPages: 0 });
    }
    if (areaId && !selectedAreas.includes(areaId)) {
      return Response.json({ items: [], total: 0, page, perPage: PER_PAGE, totalPages: 0 });
    }
  }

  const filters: ListingFilters = {
    categoryKey: category && category !== "all" ? category : undefined,
    areaId,
    condition,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    sort,
    module: meta.enumValue,
    areaIds: selectedAreas ?? undefined,
  };
  // Browsing reads the cached anonymous feed (docs/cache.md);
  // a text search is a one-off variant and reads directly.
  // Favorites are personal, so they are overlaid after either
  // path and never enter the cache.
  const feed = q
    ? await getPublicListings({ ...filters, search: q }, page, PER_PAGE).then(
        (result) => ({
          items: (result.items as never[]).map((l) =>
            toListingCard(l as never),
          ),
          total: result.total,
          page: result.page,
          perPage: result.perPage,
          totalPages: result.totalPages,
        }),
      )
    : await getPublicFeedCached(filters, page, PER_PAGE);
  const session = await auth();
  const favIds = await favoriteIdSet(
    session?.user?.id,
    feed.items.map((l) => l.id),
  );
  return Response.json({
    ...feed,
    items: feed.items.map((l) => ({ ...l, isFavorite: favIds.has(l.id) })),
  });
}

export async function POST(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) return err("Unauthorized", 401);
  const userId = session.user.id;
  const limited = await enforceRateLimit({
    bucket: "listing_create",
    request,
    userId,
    userLimitKey: "rate_limit_listing_user_per_hour",
    ipLimitKey: "rate_limit_listing_ip_per_hour",
    failClosed: true,
  });
  if (limited) return limited;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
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
  // Phase 4 module fields.
  const moduleKey =
    typeof body.module === "string" && body.module.trim()
      ? body.module.trim()
      : "books";
  const meta = moduleMetaByKey(moduleKey);
  if (!meta) {
    return err(
      moduleKey === "tutors"
        ? "Tutors is not a listing module. Create a tutor profile instead."
        : "Unknown listing module",
      400,
    );
  }
  if (!(await isModuleEnabled(moduleKey))) {
    return err("This section is not live yet", 403);
  }
  const genderRaw = typeof body.gender === "string" ? body.gender : "";
  const gender =
    genderRaw === "MALE" || genderRaw === "FEMALE" ? genderRaw : null;
  const swapWanted =
    typeof body.swapWanted === "string" && body.swapWanted.trim()
      ? body.swapWanted.trim()
      : "";
  const bundleItemsRaw = Array.isArray(body.bundleItems)
    ? body.bundleItems
    : [];
  const bundleItems = bundleItemsRaw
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
  const imagesRaw = Array.isArray(body.images) ? body.images : [];

  if (!title) return err("Title is required", 400);
  if (title.length > LISTING_TITLE_LIMIT) {
    return err(`Title must be at most ${LISTING_TITLE_LIMIT} characters`, 400);
  }
  if (moduleKey === "books" && !author) {
    return err("Author is required", 400);
  }
  if (author.length > LISTING_AUTHOR_LIMIT) {
    return err(
      `Author must be at most ${LISTING_AUTHOR_LIMIT} characters`,
      400,
    );
  }
  // Non-book modules use the "general" category unless one is given.
  const effectiveCategoryKey = categoryKey || "general";
  if (!condition) return err("Invalid condition", 400);
  // Giveaway is always free: any price sent is ignored and forced to 0.
  const effectivePrice = moduleKey === "giveaway" ? 0 : price;
  if (!Number.isFinite(effectivePrice) || effectivePrice < 0 || effectivePrice > LISTING_PRICE_MAX_BDT) {
    return err("Invalid price", 400);
  }
  if (moduleKey !== "giveaway" && effectivePrice <= 0) {
    return err("Price is required", 400);
  }
  // Mess seats: gender tag is mandatory.
  if (moduleKey === "mess_seats" && !gender) {
    return err("Gender tag is required for a mess seat", 400);
  }
  // Mandatory phone verification gates posting in every module.
  // Buying and proposals are not blocked, only posting.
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
  // Book swap: the wanted book is part of the listing.
  if (moduleKey === "book_swap" && !swapWanted) {
    return err("Tell which book you want in exchange", 400);
  }
  // Mess-leaving bundle: one listing holding several items.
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
  if (description.length > LISTING_DESCRIPTION_LIMIT) {
    return err(
      `Description must be at most ${LISTING_DESCRIPTION_LIMIT} characters`,
      400,
    );
  }
  // No phone number or address in the description.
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

  const posts = await getWeeklyPostsLeft(userId);
  if (posts.left <= 0) {
    return err("Weekly post limit reached", 429);
  }

  const uploadLimits = await getUploadLimits();
  const images: {
    url: string;
    source: "UPLOAD" | "DRIVE";
    storageKey?: string;
    providerId?: string;
    sizeBytes?: number;
    width?: number;
    height?: number;
  }[] = [];
  if (imagesRaw.length > LISTING_MAX_PHOTOS)
    return err(`At most ${LISTING_MAX_PHOTOS} photos`, 400);
  for (const raw of imagesRaw) {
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
    if (img.source === "drive") {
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

  let youtubeVideoIdValue: string | undefined;
  if (youtubeRaw.trim()) {
    const id = youtubeVideoId(youtubeRaw);
    if (!id) return err("Invalid YouTube link", 400);
    youtubeVideoIdValue = id;
  }

  try {
    const created = await createListing({
      sellerId: userId,
      module: meta.enumValue,
      gender: gender ?? undefined,
      swapWanted: swapWanted || undefined,
      bundleItems: bundleItems.length > 0 ? bundleItems : undefined,
      title,
      author: author || undefined,
      categoryKey: effectiveCategoryKey,
      edition,
      condition,
      price: effectivePrice,
      originalPrice,
      description,
      areaId: (area as { id: string }).id,
      youtubeVideoId: youtubeVideoIdValue,
      images,
    });
    const c = created as {
      id: string;
      slug: string;
      status: string;
    };
    // A listing waiting for review is announced to the Telegram
    // admin chat with full product information and Accept / Deny
    // buttons. Fire-and-forget: Telegram never breaks posting, and
    // a listing that goes live at once (trusted user) is never
    // announced.
    if (c.status === "ACTIVE") revalidateListings();
    if (c.status === "REVIEW") {
      after(async () => {
        await notifyListingForReview(c.id);
      });
    }
    return Response.json(
      { ok: true, id: c.id, slug: c.slug, status: c.status },
      { status: 201 },
    );
  } catch (e) {
    const suspended = (e as { code?: string }).code === "suspended";
    return err(
      (e as Error).message || "Could not create listing",
      suspended ? 403 : 400,
    );
  }
}
