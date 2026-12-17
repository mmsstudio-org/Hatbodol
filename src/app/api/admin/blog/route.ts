// HatBadal — admin blog management.
// GET /api/admin/blog?status=DRAFT|PUBLISHED|all&q=&page= — Admin /
//   q matches title BN/EN, slug, excerpt, category, tag, byline
//   override and author name/email.
//   Super Admin. Paginated, newest first.
// POST /api/admin/blog — create. A new post is always DRAFT; publishing
//   is an explicit PATCH action, never automatic.

import { adminSession, pageParams } from "@/lib/admin-guard";
import db from "@/lib/db";
import { BLOG_LIMITS, validateBlogFields } from "@/lib/field-limits";
import { markStoredFilesAttached } from "@/lib/storage";
import {
  blogSlug,
  isValidTiptapDoc,
  normalizeAuthorName,
  toBlogCard,
  type BlogPostRow,
} from "@/lib/blog";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function str(body: Record<string, unknown>, key: string): string {
  const v = typeof body[key] === "string" ? body[key].trim() : "";
  return v;
}

function optUrl(body: Record<string, unknown>, key: string): string | null {
  const v = str(body, key);
  if (!v) return null;
  if (!/^https?:\/\//.test(v)) return null;
  return v;
}

function tagsOf(body: Record<string, unknown>): string[] {
  if (!Array.isArray(body.tags)) return [];
  return body.tags
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, BLOG_LIMITS.maxTags);
}

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  let n = 2;
  for (;;) {
    const existing = (await db.blogPost.findUnique({
      where: { slug },
      select: { id: true },
    })) as { id: string } | null;
    if (!existing || existing.id === excludeId) return slug;
    slug = `${base}-${n++}`;
  }
}

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.blog" });
  if (!gate.ok) return gate.response;
  const { searchParams } = new URL(request.url);
  const { page, perPage } = pageParams(request, 10);
  const rawStatus = (searchParams.get("status") ?? "all").trim().toUpperCase();
  const status =
    rawStatus === "DRAFT" || rawStatus === "PUBLISHED" ? rawStatus : "all";
  const q = (searchParams.get("q") ?? "").trim().slice(0, 100);
  const where: Record<string, unknown> = {};
  if (status !== "all") where.status = status;
  if (q) {
    // Match anything an admin might type: both titles, slug,
    // excerpt, category, a tag, the byline override, or the
    // author account name / email.
    where.OR = [
      { titleBn: { contains: q, mode: "insensitive" } },
      { titleEn: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { excerpt: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
      { tags: { has: q } },
      { authorName: { contains: q, mode: "insensitive" } },
      { author: { name: { contains: q, mode: "insensitive" } } },
      { author: { firstName: { contains: q, mode: "insensitive" } } },
      { author: { displayName: { contains: q, mode: "insensitive" } } },
      { author: { email: { contains: q, mode: "insensitive" } } },
    ];
  }
  const [items, total] = await Promise.all([
    db.blogPost.findMany({
      where,
      include: { author: { select: { name: true, firstName: true, displayName: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.blogPost.count({ where }),
  ]);
  return Response.json({
    items: (items as BlogPostRow[]).map(toBlogCard),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "admin.blog" });
  if (!gate.ok) return gate.response;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const limitError = validateBlogFields(body);
  if (limitError) return err(limitError, 400);
  const titleBn = str(body, "titleBn");
  const titleEn = str(body, "titleEn") || null;
  const excerpt = str(body, "excerpt");
  const category = str(body, "category");
  const coverImageUrl = optUrl(body, "coverImageUrl");
  // Where an uploaded cover lives (fix batch 5). Only kept when a
  // cover URL came with it; Drive covers have no storage record.
  const coverStorageKey = coverImageUrl
    ? str(body, "coverStorageKey") || null
    : null;
  const coverProviderId = coverImageUrl
    ? str(body, "coverProviderId") || null
    : null;
  const coverSizeBytes =
    coverImageUrl &&
    typeof body.coverSizeBytes === "number" &&
    body.coverSizeBytes > 0
      ? Math.round(body.coverSizeBytes)
      : null;
  const tags = tagsOf(body);
  if (!titleBn) return err("Title (Bangla) is required", 400);
  if (!excerpt) return err("Excerpt is required", 400);
  if (!category) return err("Category is required", 400);
  if (!isValidTiptapDoc(body.content)) {
    return err("Content must be a rich text document", 400);
  }
  const slug = await uniqueSlug(blogSlug(titleBn, titleEn));
  const created = (await db.blogPost.create({
    data: {
      slug,
      titleBn,
      titleEn,
      excerpt,
      content: body.content as never,
      coverImageUrl,
      coverStorageKey,
      coverProviderId,
      coverSizeBytes,
      category,
      authorName: normalizeAuthorName(body.authorName),
      tags,
      status: "DRAFT",
      authorId: gate.session.user.id,
    },
    include: { author: { select: { name: true, firstName: true, displayName: true } } },
  })) as BlogPostRow;
  // Orphan tracking: cover + inline content images are attached
  // to this post. Drive covers have no StoredFile row.
  await markStoredFilesAttached({
    keys: [coverStorageKey],
    urls: [coverImageUrl],
    content: body.content,
    attachedType: "BlogPost",
    attachedId: created.id,
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "blog.create",
      entityType: "BlogPost",
      entityId: created.id,
      details: { slug, titleBn },
    },
  });
  return Response.json({ ok: true, item: toBlogCard(created) }, { status: 201 });
}
