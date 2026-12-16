// HatBodol — admin actions on one blog post.
// GET /api/admin/blog/[id] — one post (for the editor).
// PATCH — edit fields, or { action: "publish" } / { action: "unpublish" }.
//   Publishing is explicit only; editing a published post never changes
//   its status. First publish sets publishedAt.
// DELETE — hard delete; the audit entry stays on record.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { BLOG_LIMITS, validateBlogFields } from "@/lib/field-limits";
import {
  deleteObject,
  deleteObjectByUrl,
  markStoredFilesAttached,
} from "@/lib/storage";
import { requireTotpWindow } from "@/lib/totp";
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
    include: { author: { select: { name: true, firstName: true, displayName: true } } },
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
      include: { author: { select: { name: true, firstName: true, displayName: true } } },
    })) as BlogPostRow;
    await markStoredFilesAttached({
      keys: [updated.coverStorageKey],
      urls: [updated.coverImageUrl],
      content: updated.content,
      attachedType: "BlogPost",
      attachedId: id,
    });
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
      include: { author: { select: { name: true, firstName: true, displayName: true } } },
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
  // Author display override: string sets it, empty/null clears it.
  if (typeof body.authorName === "string" || body.authorName === null) {
    data.authorName = normalizeAuthorName(body.authorName);
  }
  if (body.content !== undefined) {
    if (!isValidTiptapDoc(body.content)) {
      return err("Content must be a rich text document", 400);
    }
    data.content = body.content as never;
  }
  // Cover change (fix batch 5): remember the old cover so its file
  // can be deleted from the storage it lives on after the update.
  let oldCover: {
    url: string | null;
    key: string | null;
    providerId: string | null;
  } | null = null;
  if (typeof body.coverImageUrl === "string" || body.coverImageUrl === null) {
    const v =
      typeof body.coverImageUrl === "string"
        ? str(body, "coverImageUrl")
        : "";
    const newUrl = v && /^https?:\/\//.test(v) ? v : null;
    if (newUrl !== post.coverImageUrl) {
      oldCover = {
        url: post.coverImageUrl,
        key: post.coverStorageKey ?? null,
        providerId: post.coverProviderId ?? null,
      };
      data.coverImageUrl = newUrl;
      data.coverStorageKey = newUrl
        ? str(body, "coverStorageKey") || null
        : null;
      data.coverProviderId = newUrl
        ? str(body, "coverProviderId") || null
        : null;
      data.coverSizeBytes =
        newUrl &&
        typeof body.coverSizeBytes === "number" &&
        body.coverSizeBytes > 0
          ? Math.round(body.coverSizeBytes)
          : null;
    } else if (newUrl && !post.coverStorageKey && str(body, "coverStorageKey")) {
      // Same cover, storage record arrived late: fill it in.
      data.coverStorageKey = str(body, "coverStorageKey");
      data.coverProviderId = str(body, "coverProviderId") || null;
      data.coverSizeBytes =
        typeof body.coverSizeBytes === "number" && body.coverSizeBytes > 0
          ? Math.round(body.coverSizeBytes)
          : null;
    }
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
    include: { author: { select: { name: true, firstName: true, displayName: true } } },
  })) as BlogPostRow;
  // Orphan tracking: the saved cover + inline images attach to
  // this post before the replaced cover file is removed below.
  await markStoredFilesAttached({
    keys: [updated.coverStorageKey],
    urls: [updated.coverImageUrl],
    content: updated.content,
    attachedType: "BlogPost",
    attachedId: id,
  });
  if (oldCover && (oldCover.key || oldCover.url)) {
    // Best-effort: the post already points at the new cover; a
    // failed object delete leaves an orphan, never a broken post.
    const cleanup = oldCover.key
      ? deleteObject(oldCover.key, oldCover.providerId)
      : deleteObjectByUrl(oldCover.url ?? "", oldCover.providerId);
    const removed = await cleanup.then(() => true).catch(() => false);
    // Keep StoredFile tracking truthful: deleted file drops its
    // row; a failed delete goes back to pending so orphan
    // cleanup retries it instead of leaving an attached ghost.
    const where = oldCover.key
      ? { key: oldCover.key }
      : { url: oldCover.url ?? "" };
    if (removed) {
      await db.storedFile.deleteMany({ where }).catch(() => undefined);
    } else {
      await db.storedFile
        .updateMany({ where, data: { status: "PENDING" } })
        .catch(() => undefined);
    }
  }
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
  // Remove the cover file from the storage it lives on (fix batch
  // 5). Best-effort: the post is already gone.
  if (post.coverStorageKey) {
    await deleteObject(post.coverStorageKey, post.coverProviderId).catch(
      () => undefined,
    );
  } else if (post.coverImageUrl) {
    await deleteObjectByUrl(post.coverImageUrl, post.coverProviderId).catch(
      () => undefined,
    );
  }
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
