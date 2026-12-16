// HatBodol — MCP content tools: blog update/delete and gallery.
// Blog create, publish and list live in src/lib/mcp-server.ts;
// these follow the same admin rules (limits rejected, never
// truncated; cover and photo files deleted from their original
// storage provider on replace and delete).

import { z } from "zod";
import db from "@/lib/db";
import { BLOG_LIMITS, validateBlogFields } from "@/lib/field-limits";
import {
  isValidTiptapDoc,
  normalizeAuthorName,
  toBlogCard,
  type BlogPostRow,
} from "@/lib/blog";
import {
  parseGalleryBody,
  toAdminGalleryItem,
  type GalleryRow,
} from "@/lib/gallery";
import {
  deleteObject,
  deleteObjectByUrl,
  markStoredFilesAttached,
} from "@/lib/storage";
import {
  auditMcp,
  err,
  pageArgs,
  paged,
  runTool,
  text,
  type GatedTool,
  type McpCtx,
} from "@/lib/mcp-toolkit";
import { deleteBlogImages } from "@/lib/blog-images";

async function loadBlog(idOrSlug: string): Promise<BlogPostRow | null> {
  const include = {
    author: { select: { name: true, firstName: true, displayName: true } },
  };
  const byId = (await db.blogPost.findUnique({
    where: { id: idOrSlug },
    include,
  })) as BlogPostRow | null;
  if (byId) return byId;
  return (await db.blogPost.findUnique({
    where: { slug: idOrSlug },
    include,
  })) as BlogPostRow | null;
}

async function uniqueBlogSlug(
  base: string,
  excludeId: string,
): Promise<string> {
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

async function deleteCover(post: BlogPostRow): Promise<void> {
  if (post.coverStorageKey) {
    await deleteObject(post.coverStorageKey, post.coverProviderId).catch(
      () => undefined,
    );
  } else if (post.coverImageUrl) {
    await deleteObjectByUrl(post.coverImageUrl, post.coverProviderId).catch(
      () => undefined,
    );
  }
}

/** Gallery description input: a Tiptap document, or plain text
 *  which becomes one paragraph per blank-line separated block. */
function descriptionInput(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return {
    type: "doc",
    content: trimmed.split(/\n\s*\n/).map((para) => ({
      type: "paragraph",
      content: [{ type: "text", text: para.trim() }],
    })),
  };
}

async function deleteGalleryPhoto(item: GalleryRow): Promise<void> {
  if (item.photoStorageKey) {
    await deleteObject(item.photoStorageKey, item.photoProviderId).catch(
      () => undefined,
    );
  } else if (item.photoUrl) {
    await deleteObjectByUrl(item.photoUrl, item.photoProviderId).catch(
      () => undefined,
    );
  }
}

export function registerContentTools(tool: GatedTool, ctx: McpCtx): void {
  tool("blog.update")(
    "blog_post_update",
    "Edit a blog post by slug or id. Only the fields given change; the slug stays stable unless newSlug is given. authorName sets the displayed byline override; empty string or null clears it back to the owning admin's name. status DRAFT unpublishes; status PUBLISHED also needs the blog.publish scope. Limits are rejected, never truncated, same as the admin blog API.",
    {
      slug: z.string().describe("Slug (or id) of the post"),
      titleBn: z.string().optional(),
      titleEn: z.string().nullable().optional(),
      excerpt: z.string().optional(),
      content: z.unknown().optional().describe("Tiptap JSON document"),
      category: z.string().optional(),
      authorName: z.string().nullable().optional(),
      tags: z.array(z.string()).optional(),
      coverImageUrl: z.string().nullable().optional(),
      newSlug: z.string().optional(),
      status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
    },
    async (input) =>
      runTool(async () => {
        if (input.status === "PUBLISHED" && !ctx.can("blog.publish")) {
          return err(
            "Permission denied: publishing also needs the blog.publish scope. Update without status, or ask a Super Admin to enable blog.publish for this key.",
          );
        }
        const post = await loadBlog(input.slug);
        if (!post) return err(`No blog post '${input.slug}'`);
        const limitError = validateBlogFields(input);
        if (limitError) return err(limitError);
        const data: Record<string, unknown> = {};
        if (input.titleBn !== undefined) {
          if (!input.titleBn.trim()) return err("titleBn cannot be empty");
          data.titleBn = input.titleBn.trim();
        }
        if (input.titleEn !== undefined) {
          data.titleEn = input.titleEn?.trim() || null;
        }
        if (input.excerpt !== undefined) {
          if (!input.excerpt.trim()) return err("excerpt cannot be empty");
          data.excerpt = input.excerpt.trim();
        }
        if (input.category !== undefined) {
          if (!input.category.trim()) return err("category cannot be empty");
          data.category = input.category.trim();
        }
        if (input.authorName !== undefined) {
          data.authorName = normalizeAuthorName(input.authorName);
        }
        if (input.content !== undefined) {
          if (!isValidTiptapDoc(input.content)) {
            return err(
              "content must be a Tiptap document: { type: 'doc', content: [...] }",
            );
          }
          data.content = input.content;
        }
        if (input.tags !== undefined) {
          data.tags = input.tags
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, BLOG_LIMITS.maxTags);
        }
        let oldCover: BlogPostRow | null = null;
        if (input.coverImageUrl !== undefined) {
          const v = input.coverImageUrl?.trim() ?? "";
          const newUrl = v && /^https?:\/\//.test(v) ? v : null;
          if (v && !newUrl) return err("coverImageUrl must be an http(s) URL");
          if (newUrl !== post.coverImageUrl) {
            oldCover = post;
            data.coverImageUrl = newUrl;
            data.coverStorageKey = null;
            data.coverProviderId = null;
            data.coverSizeBytes = null;
          }
        }
        if (input.newSlug !== undefined) {
          const base =
            input.newSlug
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "")
              .slice(0, BLOG_LIMITS.slug) || "blog-post";
          data.slug = await uniqueBlogSlug(base, post.id);
        }
        if (input.status !== undefined && input.status !== post.status) {
          data.status = input.status;
          if (input.status === "PUBLISHED" && !post.publishedAt) {
            data.publishedAt = new Date();
          }
        }
        if (Object.keys(data).length === 0) return err("Nothing to update");
        const updated = (await db.blogPost.update({
          where: { id: post.id },
          data: data as never,
          include: { author: { select: { name: true, firstName: true, displayName: true } } },
        })) as BlogPostRow;
        await markStoredFilesAttached({
          keys: [updated.coverStorageKey],
          urls: [updated.coverImageUrl],
          content: updated.content,
          attachedType: "BlogPost",
          attachedId: post.id,
        });
        if (oldCover) await deleteCover(oldCover);
        await auditMcp(ctx.keyName, "blog.update", "BlogPost", post.id, {
          slug: updated.slug,
          fields: Object.keys(data),
        });
        return text({ ok: true, post: toBlogCard(updated) });
      }),
  );

  tool("blog.delete")(
    "blog_post_delete",
    "Permanently delete a blog post by slug or id, including its cover image file from its original storage provider. This cannot be undone.",
    { slug: z.string().describe("Slug (or id) of the post") },
    async ({ slug }) =>
      runTool(async () => {
        const post = await loadBlog(slug);
        if (!post) return err(`No blog post '${slug}'`);
        await db.blogPost.delete({ where: { id: post.id } });
        await deleteBlogImages(post);
        await auditMcp(ctx.keyName, "blog.delete", "BlogPost", post.id, {
          slug: post.slug,
          titleBn: post.titleBn,
        });
        return text({ ok: true, slug: post.slug, status: "DELETED" });
      }),
  );

  tool("gallery.read")(
    "gallery_list",
    "List gallery items (photos and YouTube videos, visible and hidden) in manual order, paginated. type filters PHOTO or VIDEO, isPublished filters visibility, search matches titles.",
    {
      type: z.enum(["PHOTO", "VIDEO"]).optional(),
      isPublished: z.boolean().optional(),
      search: z.string().optional(),
      ...pageArgs,
    },
    async ({ type, isPublished, search, page, perPage }) =>
      runTool(async () => {
        const where: Record<string, unknown> = {};
        if (type) where.type = type;
        if (isPublished !== undefined) where.isPublished = isPublished;
        const q = search?.trim();
        if (q) {
          where.OR = [
            { titleBn: { contains: q, mode: "insensitive" } },
            { titleEn: { contains: q, mode: "insensitive" } },
          ];
        }
        const [items, total] = await Promise.all([
          db.galleryItem.findMany({
            where,
            orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
            skip: (page - 1) * perPage,
            take: perPage,
          }),
          db.galleryItem.count({ where }),
        ]);
        return text(
          paged(
            (items as GalleryRow[]).map(toAdminGalleryItem),
            total,
            page,
            perPage,
          ),
        );
      }),
  );

  tool("gallery.write")(
    "gallery_create",
    "Add a gallery item. type PHOTO needs photoUrl (public http(s) URL); type VIDEO needs youtubeUrl (YouTube only). titleBn is required, titleEn optional. descriptionBn and descriptionEn accept a Tiptap JSON document or plain text. isPublished defaults true; new items go to the end of the manual order unless sortOrder is given.",
    {
      type: z.enum(["PHOTO", "VIDEO"]),
      titleBn: z.string(),
      titleEn: z.string().optional(),
      descriptionBn: z.unknown().optional(),
      descriptionEn: z.unknown().optional(),
      photoUrl: z.string().optional(),
      youtubeUrl: z.string().optional(),
      isPublished: z.boolean().optional().default(true),
      sortOrder: z.number().int().optional(),
    },
    async (input) =>
      runTool(async () => {
        const parsed = parseGalleryBody({
          ...input,
          descriptionBn: descriptionInput(input.descriptionBn),
          descriptionEn: descriptionInput(input.descriptionEn),
        });
        if ("error" in parsed) return err(parsed.error);
        let sortOrder = input.sortOrder;
        if (sortOrder === undefined) {
          const last = (await db.galleryItem.findFirst({
            orderBy: { sortOrder: "desc" },
            select: { sortOrder: true },
          })) as { sortOrder: number } | null;
          sortOrder = (last?.sortOrder ?? -1) + 1;
        }
        const created = (await db.galleryItem.create({
          data: {
            ...parsed.data,
            descriptionBn: parsed.data.descriptionBn as never,
            descriptionEn: parsed.data.descriptionEn as never,
            sortOrder,
          },
        })) as GalleryRow;
        await markStoredFilesAttached({
          keys: [created.photoStorageKey],
          urls: [created.photoUrl],
          content: [created.descriptionBn, created.descriptionEn],
          attachedType: "GalleryItem",
          attachedId: created.id,
        });
        await auditMcp(ctx.keyName, "gallery.create", "GalleryItem", created.id, {
          type: created.type,
          titleBn: created.titleBn,
        });
        return text({ ok: true, item: toAdminGalleryItem(created) });
      }),
  );

  tool("gallery.write")(
    "gallery_update",
    "Edit a gallery item by id: title, description (Tiptap JSON or plain text), photoUrl or youtubeUrl, type, isPublished visibility, sortOrder, or move up/down in the manual order. Only the fields given change. A replaced photo file is deleted from its original storage provider.",
    {
      id: z.string(),
      type: z.enum(["PHOTO", "VIDEO"]).optional(),
      titleBn: z.string().optional(),
      titleEn: z.string().nullable().optional(),
      descriptionBn: z.unknown().optional(),
      descriptionEn: z.unknown().optional(),
      photoUrl: z.string().optional(),
      youtubeUrl: z.string().optional(),
      isPublished: z.boolean().optional(),
      sortOrder: z.number().int().optional(),
      move: z.enum(["up", "down"]).optional(),
    },
    async (input) =>
      runTool(async () => {
        const item = (await db.galleryItem.findUnique({
          where: { id: input.id },
        })) as GalleryRow | null;
        if (!item) return err(`No gallery item '${input.id}'`);

        if (input.move) {
          const neighbour = (await db.galleryItem.findFirst({
            where:
              input.move === "up"
                ? { sortOrder: { lt: item.sortOrder } }
                : { sortOrder: { gt: item.sortOrder } },
            orderBy: { sortOrder: input.move === "up" ? "desc" : "asc" },
          })) as GalleryRow | null;
          if (neighbour) {
            await db.$transaction([
              db.galleryItem.update({
                where: { id: item.id },
                data: { sortOrder: neighbour.sortOrder },
              }),
              db.galleryItem.update({
                where: { id: neighbour.id },
                data: { sortOrder: item.sortOrder },
              }),
            ]);
            await auditMcp(ctx.keyName, "gallery.move", "GalleryItem", item.id, {
              direction: input.move,
            });
          }
          const moved = (await db.galleryItem.findUnique({
            where: { id: item.id },
          })) as GalleryRow;
          return text({ ok: true, item: toAdminGalleryItem(moved) });
        }

        const body: Record<string, unknown> = {
          type: input.type ?? item.type,
          titleBn: input.titleBn ?? item.titleBn,
          titleEn: input.titleEn !== undefined ? input.titleEn : item.titleEn,
          descriptionBn:
            input.descriptionBn !== undefined
              ? descriptionInput(input.descriptionBn)
              : item.descriptionBn,
          descriptionEn:
            input.descriptionEn !== undefined
              ? descriptionInput(input.descriptionEn)
              : item.descriptionEn,
          photoUrl: input.photoUrl ?? item.photoUrl,
          photoStorageKey:
            input.photoUrl && input.photoUrl !== item.photoUrl
              ? null
              : item.photoStorageKey,
          photoProviderId:
            input.photoUrl && input.photoUrl !== item.photoUrl
              ? null
              : item.photoProviderId,
          photoSizeBytes:
            input.photoUrl && input.photoUrl !== item.photoUrl
              ? null
              : item.photoSizeBytes,
          youtubeUrl: input.youtubeUrl ?? item.youtubeUrl,
          isPublished: input.isPublished ?? item.isPublished,
        };
        const parsed = parseGalleryBody(body);
        if ("error" in parsed) return err(parsed.error);
        const oldPhoto =
          item.photoUrl && item.photoUrl !== parsed.data.photoUrl ? item : null;
        const updated = (await db.galleryItem.update({
          where: { id: item.id },
          data: {
            ...parsed.data,
            descriptionBn: parsed.data.descriptionBn as never,
            descriptionEn: parsed.data.descriptionEn as never,
            ...(input.sortOrder !== undefined
              ? { sortOrder: input.sortOrder }
              : {}),
          },
        })) as GalleryRow;
        await markStoredFilesAttached({
          keys: [updated.photoStorageKey],
          urls: [updated.photoUrl],
          content: [updated.descriptionBn, updated.descriptionEn],
          attachedType: "GalleryItem",
          attachedId: updated.id,
        });
        if (oldPhoto) await deleteGalleryPhoto(oldPhoto);
        await auditMcp(
          ctx.keyName,
          input.isPublished !== undefined &&
            input.isPublished !== item.isPublished
            ? input.isPublished
              ? "gallery.publish"
              : "gallery.hide"
            : "gallery.update",
          "GalleryItem",
          item.id,
          { type: updated.type, titleBn: updated.titleBn },
        );
        return text({ ok: true, item: toAdminGalleryItem(updated) });
      }),
  );

  tool("gallery.delete")(
    "gallery_delete",
    "Permanently delete a gallery item by id, including its photo file from its original storage provider. This cannot be undone.",
    { id: z.string() },
    async ({ id }) =>
      runTool(async () => {
        const item = (await db.galleryItem.findUnique({
          where: { id },
        })) as GalleryRow | null;
        if (!item) return err(`No gallery item '${id}'`);
        await db.galleryItem.delete({ where: { id } });
        await deleteGalleryPhoto(item);
        await auditMcp(ctx.keyName, "gallery.delete", "GalleryItem", id, {
          type: item.type,
          titleBn: item.titleBn,
        });
        return text({ ok: true, id, status: "DELETED" });
      }),
  );
}
