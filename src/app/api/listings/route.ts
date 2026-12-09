// HatBodol — public listings feed + create.
// GET /api/listings?q=&category=&area=&page= — public, ACTIVE only,
// 8 per page. `area` accepts an area slug or id. Reading the request
// search params keeps the route dynamic (never prerendered).
// POST /api/listings — signed in only. Weekly post limit, area must be
// effectively enabled, description must not contain a phone number.
// New listings start in REVIEW (trusted users go live at once, see
// createListing in src/lib/listings.ts).

import { auth } from "@/auth";
import db from "@/lib/db";
import { getPublicListings, createListing } from "@/lib/listings";
import { getWeeklyPostsLeft } from "@/lib/limits";
import { isEffectivelyEnabled, listAddressNodes } from "@/lib/addresses";
import { driveDirectUrl, youtubeVideoId } from "@/lib/media";
import { toListingCard } from "@/lib/shop";

const PER_PAGE = 8;

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const q = sp.get("q") ?? undefined;
  const category = sp.get("category") ?? undefined;
  const areaParam = sp.get("area") ?? undefined;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const sortRaw = sp.get("sort") ?? "newest";
  const sort =
    sortRaw === "price_asc" || sortRaw === "price_desc" ? sortRaw : "newest";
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

  const result = await getPublicListings(
    {
      search: q,
      categoryKey: category && category !== "all" ? category : undefined,
      areaId,
      condition,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
      sort,
    },
    page,
    PER_PAGE,
  );
  return Response.json({
    items: (result.items as never[]).map((l) =>
      toListingCard(l as never),
    ),
    total: result.total,
    page: result.page,
    perPage: result.perPage,
    totalPages: result.totalPages,
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return err("Unauthorized", 401);
  const userId = session.user.id;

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

  if (!title || title.length > 120) return err("Title is required", 400);
  if (!author) return err("Author is required", 400);
  if (!categoryKey) return err("Category is required", 400);
  if (!condition) return err("Invalid condition", 400);
  if (!Number.isFinite(price) || price < 0 || price > 100000) {
    return err("Invalid price", 400);
  }
  if (
    originalPrice !== undefined &&
    (!Number.isFinite(originalPrice) || originalPrice < 0)
  ) {
    return err("Invalid original price", 400);
  }
  if (!description || description.length > 1000) {
    return err("Description is required", 400);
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

  const images: { url: string; source: "UPLOAD" | "DRIVE"; storageKey?: string }[] = [];
  for (const raw of imagesRaw.slice(0, 4)) {
    const img = raw as { url?: unknown; source?: unknown; storageKey?: unknown };
    if (typeof img.url !== "string" || !img.url) continue;
    if (img.source === "drive") {
      const direct = driveDirectUrl(img.url);
      if (!direct) return err("Invalid Google Drive link", 400);
      images.push({ url: direct, source: "DRIVE" });
    } else {
      images.push({
        url: img.url,
        source: "UPLOAD",
        storageKey:
          typeof img.storageKey === "string" ? img.storageKey : undefined,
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
      title,
      author,
      categoryKey,
      edition,
      condition,
      price,
      originalPrice,
      description,
      areaId: (area as { id: string }).id,
      youtubeVideoId: youtubeVideoIdValue,
      images,
    });
    const c = created as { id: string; slug: string; status: string };
    return Response.json(
      { ok: true, id: c.id, slug: c.slug, status: c.status },
      { status: 201 },
    );
  } catch (e) {
    return err((e as Error).message || "Could not create listing", 400);
  }
}
