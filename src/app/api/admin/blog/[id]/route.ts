// HatBodol — admin actions on one blog post.
// GET /api/admin/blog/[id] — one post (for the editor).
// PATCH — edit fields, or { action: "publish" } / { action: "unpublish" }.
//   Publishing is explicit only; editing a published post never changes
//   its status. First publish sets publishedAt.
// DELETE — hard delete; the audit entry stays on record.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { BLOG_LIMITS, validateBlogFields } from "@/lib/field-limits";
import { requireTotpWindow } from "@/lib/totp";
import {
  blogSlug,
  isValidTiptapDoc,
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

async function uniqueSlug(base: string, excludeId: string): Promise<string> {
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

async function load(id: string) {
  return (await db.blogPost.findUnique({
    where: { id },
    include: { author: { select: { name: true, firstName: true } } },
  })) as BlogPostRow | null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.blog" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const post = await load(id);
  if (!post) return err("post not found", 404);
  return Response.json({ item: toBlogCard(post), content: post.content });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.blog" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const post = await load(id);
  if (!post) return err("post not found", 404);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const actorId = gate.session.user.id;

  // Over-limit field values are rejected with a clear error, never
  // silently truncated (see src/lib/field-limits.ts).
  const limitError = validateBlogFields(body);
  if (limitError) return err(limitError, 400);

  if (body.action === "publish") {
    if (post.status === "PUBLISHED") {
      return Response.json({ ok: true, item: toBlogCard(post) });
    }
    const updated = (await db.blogPost.update({
      where: { id },
      data: {
        status: "PUBLISHED",
        publishedAt: post.publishedAt ?? new Date(),
      },
      include: { author: { select: { name: true, firstName: true } } },
    })) as BlogPostRow;
    await db.auditLog.create({
      data: {
        actorId,
        action: "blog.publish",
        entityType: "BlogPost",
        entityId: id,
        details: { slug: post.slug },
      },
    });
    return Response.json({ ok: true, item: toBlogCard(updated) });
  }
  if (body.action === "unpublish") {
    if (post.status === "DRAFT") {
      return Response.json({ ok: true, item: toBlogCard(post) });
    }
    const updated = (await db.blogPost.update({
      where: { id },
      data: { status: "DRAFT" },
      include: { author: { select: { name: true, firstName: true } } },
    })) as BlogPostRow;
    await db.auditLog.create({
      data: {
        actorId,
        action: "blog.unpublish",
        entityType: "BlogPost",
        entityId: id,
        details: { slug: post.slug },
      },
    });
    return Response.json({ ok: true, item: toBlogCard(updated) });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.titleBn === "string") {
    const titleBn = str(body, "titleBn");
    if (!titleBn) return err("Title (Bangla) is required", 400);
    data.titleBn = titleBn;
    const titleEn =
      typeof body.titleEn === "string" ? str(body, "titleEn") || null : post.titleEn;
    data.titleEn = titleEn;
    data.slug = await uniqueSlug(blogSlug(titleBn, titleEn), id);
  } else if (typeof body.titleEn === "string") {
    data.titleEn = str(body, "titleEn") || null;
  }
  if (typeof body.excerpt === "string") {
    const excerpt = str(body, "excerpt");
    if (!excerpt) return err("Excerpt is required", 400);
    data.excerpt = excerpt;
  }
  if (typeof body.category === "string") {
    const category = str(body, "category");
    if (!category) return err("Category is required", 400);
    data.category = category;
  }
  if (body.content !== undefined) {
    if (!isValidTiptapDoc(body.content)) {
      return err("Content must be a rich text document", 400);
    }
    data.content = body.content as never;
  }
  if (typeof body.coverImageUrl === "string") {
    const v = str(body, "coverImageUrl");
    data.coverImageUrl = v && /^https?:\/\//.test(v) ? v : null;
  }
  if (Array.isArray(body.tags)) {
    data.tags = body.tags
      .filter((t): t is string => typeof t === "string")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, BLOG_LIMITS.maxTags);
  }
  if (Object.keys(data).length === 0) return err("nothing to update", 400);
  const updated = (await db.blogPost.update({
    where: { id },
    data: data as never,
    include: { author: { select: { name: true, firstName: true } } },
  })) as BlogPostRow;
  await db.auditLog.create({
    data: {
      actorId,
      action: "blog.update",
      entityType: "BlogPost",
      entityId: id,
      details: { slug: updated.slug },
    },
  });
  return Response.json({ ok: true, item: toBlogCard(updated) });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.blog" });
  if (!gate.ok) return gate.response;
  const totp = await requireTotpWindow(gate.session.user.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const { id } = await params;
  const post = await load(id);
  if (!post) return err("post not found", 404);
  await db.blogPost.delete({ where: { id } });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "blog.delete",
      entityType: "BlogPost",
      entityId: id,
      details: { slug: post.slug, titleBn: post.titleBn },
    },
  });
  return Response.json({ ok: true });
}
