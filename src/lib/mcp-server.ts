// HatBodol — MCP server (Model Context Protocol, official SDK).
// Locations and blog tools live here; listings, content, admin
// and system tool groups live in src/lib/mcp-tools-*.ts. Every
// mutation is validated the same way as the admin panel and
// written to the audit log with the MCP key name as the actor.
// Read scopes are on by default for every key; serious scopes
// are off until a Super Admin enables them (src/lib/mcp-scopes.ts).
// Hierarchy: Division > District > Upazila > Area (manual).
// Post offices are NOT a level.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import db from "@/lib/db";
import {
  BLOG_LIMITS,
  validateBlogFields,
} from "@/lib/field-limits";
import {
  blogSlug,
  isValidTiptapDoc,
  normalizeAuthorName,
  toBlogCard,
  type BlogPostRow,
} from "@/lib/blog";
import { ALL_MCP_SCOPES, type McpScope } from "@/lib/mcp-scopes";
import { markStoredFilesAttached } from "@/lib/storage";
import { registerAdminTools } from "@/lib/mcp-tools-admin";
import { registerContentTools } from "@/lib/mcp-tools-content";
import { registerListingTools } from "@/lib/mcp-tools-listings";
import { registerSystemTools } from "@/lib/mcp-tools-system";
import {
  createLocation,
  deleteLocation,
  listLocationChildren,
  updateLocation,
  type LocationActor,
} from "@/lib/location-admin";

function text(obj: unknown): { content: { type: "text"; text: string }[] } {
  return { content: [{ type: "text" as const, text: JSON.stringify(obj, null, 2) }] };
}

function err(message: string): { content: { type: "text"; text: string }[]; isError: true } {
  return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true as const };
}

export function createMcpServer(
  keyName: string,
  permissions: McpScope[] = ALL_MCP_SCOPES,
): McpServer {
  const actor: LocationActor = { type: "mcp", keyName };
  const can = (scope: McpScope) => permissions.includes(scope);
  // Tools outside the key's scopes are never registered, so they
  // do not appear in this key's tool list at all.
  const gatedTool = (scope: McpScope): McpServer["tool"] =>
    can(scope)
      ? (server.tool.bind(server) as McpServer["tool"])
      : ((() => undefined) as unknown as McpServer["tool"]);
  const server = new McpServer(
    {
      name: "hatbodol",
      version: "0.1.0",
    },
    // Declare the tools capability up front so a key with every
    // scope switched off still answers tools/list with an empty
    // list instead of a method-not-found error.
    { capabilities: { tools: {} } },
  );

  registerListingTools(gatedTool, { keyName, can });
  registerContentTools(gatedTool, { keyName, can });
  registerAdminTools(gatedTool, { keyName, can });
  registerSystemTools(gatedTool, { keyName, can });

  gatedTool("locations.read")(
    "locations_list",
    "List locations, paginated (page, perPage, total). No parentSlug lists the Divisions (A-Z). With parentSlug lists that node's children. includeDisabled also returns disabled nodes; otherwise only effectively enabled ones (a disabled parent hides its children).",
    {
      parentSlug: z.string().optional().describe("Slug of the parent node, e.g. 'mymensingh'. Omit for Divisions."),
      includeDisabled: z.boolean().optional().default(false),
      page: z.number().int().min(1).optional().default(1),
      perPage: z.number().int().min(1).max(100).optional().default(100),
    },
    async ({ parentSlug, includeDisabled, page, perPage }) => {
      try {
        let parentId: string | null = null;
        if (parentSlug) {
          const parent = await db.addressNode.findUnique({
            where: { slug: parentSlug },
            select: { id: true },
          });
          if (!parent) return err(`No location with slug '${parentSlug}'`);
          parentId = (parent as { id: string }).id;
        }
        const rows = await listLocationChildren(parentId, includeDisabled);
        const pageRows = rows.slice((page - 1) * perPage, page * perPage);
        return text({
          total: rows.length,
          page,
          perPage,
          totalPages: Math.max(1, Math.ceil(rows.length / perPage)),
          locations: pageRows.map((r) => ({
            id: r.id,
            slug: r.slug,
            nameBn: r.nameBn,
            nameEn: r.nameEn,
            level: r.level,
            isEnabled: r.isEnabled,
            effectivelyEnabled: r.effectivelyEnabled,
            childrenCount: r.childrenCount,
            descendantsCount: r.descendantsCount,
          })),
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : "List failed");
      }
    },
  );

  gatedTool("locations.write")(
    "location_create",
    "Create a location. Give the parent by slug (omit parentSlug for a top-level Division). The level is the direct child of the parent (Division > District > Upazila > Area). After Upazila comes Area, created manually. Post offices are not a level. slug is auto-made from nameEn when omitted.",
    {
      parentSlug: z.string().optional().describe("Slug of the parent, e.g. 'mymensingh_sadar'. Omit for a Division."),
      level: z.string().optional().describe("DIVISION, DISTRICT, UPAZILA or AREA. Defaults to the parent's child level."),
      nameBn: z.string().describe("Name in Bangla, e.g. 'কাচিঝুলি'"),
      nameEn: z.string().describe("Name in English, e.g. 'Kachijhuli'"),
      slug: z.string().optional().describe("URL slug. Auto-made from nameEn when omitted."),
    },
    async ({ parentSlug, level, nameBn, nameEn, slug }) => {
      try {
        let parentId: string | null = null;
        if (parentSlug) {
          const parent = await db.addressNode.findUnique({
            where: { slug: parentSlug },
            select: { id: true },
          });
          if (!parent) return err(`No location with slug '${parentSlug}'`);
          parentId = (parent as { id: string }).id;
        }
        const created = await createLocation(
          { parentId, level, nameBn, nameEn, slug },
          actor,
        );
        return text({ ok: true, ...created });
      } catch (e) {
        return err(e instanceof Error ? e.message : "Create failed");
      }
    },
  );

  gatedTool("locations.write")(
    "location_update",
    "Rename a location and/or toggle it on or off, by slug. Toggling a parent OFF hides it and all its descendants everywhere (public pickers, onboarding, post flow) until it is on again. Returns how many descendants the change affects.",
    {
      slug: z.string().describe("Slug of the location to change"),
      nameBn: z.string().optional().describe("New Bangla name"),
      nameEn: z.string().optional().describe("New English name"),
      isEnabled: z.boolean().optional().describe("true to enable, false to disable"),
    },
    async ({ slug, nameBn, nameEn, isEnabled }) => {
      try {
        const node = await db.addressNode.findUnique({
          where: { slug },
          select: { id: true, nameBn: true, nameEn: true },
        });
        if (!node) return err(`No location with slug '${slug}'`);
        const updated = await updateLocation(
          (node as { id: string }).id,
          { nameBn, nameEn, isEnabled },
          actor,
        );
        return text({
          ok: true,
          slug,
          nameBn: (node as { nameBn: string }).nameBn,
          nameEn: (node as { nameEn: string }).nameEn,
          ...updated,
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : "Update failed");
      }
    },
  );

  gatedTool("locations.write")(
    "location_toggle",
    "Enable or disable a location by slug. Same as location_update with only isEnabled, kept as its own tool so clients can say 'turn off Dhaka division' in one call. Turning a parent OFF hides its whole subtree everywhere.",
    {
      slug: z.string().describe("Slug of the location, e.g. 'dhaka'"),
      isEnabled: z.boolean().describe("true to enable, false to disable"),
    },
    async ({ slug, isEnabled }) => {
      try {
        const node = await db.addressNode.findUnique({
          where: { slug },
          select: { id: true },
        });
        if (!node) return err(`No location with slug '${slug}'`);
        const updated = await updateLocation(
          (node as { id: string }).id,
          { isEnabled },
          actor,
        );
        return text({ ok: true, slug, ...updated });
      } catch (e) {
        return err(e instanceof Error ? e.message : "Toggle failed");
      }
    },
  );

  gatedTool("locations.delete")(
    "location_delete",
    "Delete a location by slug. Refuses when it has children (the error reports how many) unless force is true, which deletes the whole subtree. Use force carefully: a Division deletes its districts, upazilas and areas.",
    {
      slug: z.string().describe("Slug of the location to delete"),
      force: z.boolean().optional().default(false).describe("true to also delete all children"),
    },
    async ({ slug, force }) => {
      try {
        const node = await db.addressNode.findUnique({
          where: { slug },
          select: { id: true },
        });
        if (!node) return err(`No location with slug '${slug}'`);
        const result = await deleteLocation((node as { id: string }).id, force, actor);
        return text({ ok: true, slug, ...result });
      } catch (e) {
        if (e instanceof Error && e.message === "Has children") {
          const count = (e as Error & { childrenCount?: number }).childrenCount ?? 0;
          return err(
            `Refused: '${slug}' has ${count} child locations. Delete them first, or call again with force=true to delete the whole subtree.`,
          );
        }
        return err(e instanceof Error ? e.message : "Delete failed");
      }
    },
  );

  gatedTool("blog.read")(
    "blog_post_list",
    "List blog posts, newest first, paginated (page, perPage, total; limit is kept as an alias for perPage). status 'published' (default) lists only public posts; 'draft' only drafts; 'all' both. Returns cards with slug, titles, excerpt, category, tags, author and reading time.",
    {
      status: z.enum(["published", "draft", "all"]).optional().default("published"),
      page: z.number().int().min(1).optional().default(1),
      perPage: z.number().int().min(1).max(100).optional(),
      limit: z.number().int().min(1).max(100).optional(),
    },
    async ({ status, page, perPage, limit }) => {
      try {
        const take = perPage ?? limit ?? 20;
        const where: Record<string, unknown> = {};
        if (status !== "all") where.status = status.toUpperCase();
        const [rows, total] = await Promise.all([
          db.blogPost.findMany({
            where,
            include: { author: { select: { name: true, firstName: true, displayName: true } } },
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * take,
            take,
          }) as Promise<BlogPostRow[]>,
          db.blogPost.count({ where }),
        ]);
        return text({
          items: rows.map(toBlogCard),
          posts: rows.map(toBlogCard),
          total,
          page,
          perPage: take,
          totalPages: Math.max(1, Math.ceil(total / take)),
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : "List failed");
      }
    },
  );

  gatedTool("blog.create")(
    "blog_post_create",
    "Create a blog post. titleBn, excerpt, category and a Tiptap JSON content document ({ type: 'doc', content: [...] }) are required. slug is auto-made from the title when omitted. status defaults to DRAFT; publishing is explicit (see blog_post_publish). The post is owned by the first Super Admin, since an MCP key is not a user; authorName optionally overrides the displayed byline.",
    {
      titleBn: z.string().describe("Title in Bangla, e.g. 'বই কেনার আগে যা দেখবেন'"),
      titleEn: z.string().optional().describe("Title in English"),
      excerpt: z.string().describe("Short summary, up to 500 characters"),
      content: z.unknown().describe("Tiptap JSON document: { type: 'doc', content: [...] }"),
      category: z.string().describe("Free-text category, e.g. 'গাইড' or 'নিরাপত্তা'"),
      authorName: z.string().optional().describe("Optional byline override shown publicly instead of the owning admin's name. Omit to show the admin's name."),
      tags: z.array(z.string()).optional().default([]).describe("Up to 10 tags"),
      coverImageUrl: z.string().optional().describe("Public https URL of the cover image"),
      slug: z.string().optional().describe("URL slug. Auto-made from the title when omitted."),
      status: z.enum(["DRAFT", "PUBLISHED"]).optional().default("DRAFT"),
    },
    async ({ titleBn, titleEn, excerpt, content, category, authorName, tags, coverImageUrl, slug, status }) => {
      try {
        if (status === "PUBLISHED" && !can("blog.publish")) {
          return err(
            "Permission denied: this key has blog.create but not blog.publish. Create it as DRAFT, or ask a Super Admin to enable blog.publish for this key.",
          );
        }
        // Over-limit values are rejected with a clear error, never
        // silently truncated (same limits as the admin blog API).
        const limitError = validateBlogFields({
          titleBn,
          titleEn,
          excerpt,
          category,
          authorName,
          tags,
          coverImageUrl,
        });
        if (limitError) return err(limitError);
        const cleanTitle = titleBn.trim();
        if (!cleanTitle) return err("titleBn is required");
        const cleanExcerpt = excerpt.trim();
        if (!cleanExcerpt) return err("excerpt is required");
        const cleanCategory = category.trim();
        if (!cleanCategory) return err("category is required");
        if (!isValidTiptapDoc(content)) {
          return err("content must be a Tiptap document: { type: 'doc', content: [...] }");
        }
        const cleanTags = (tags ?? [])
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, BLOG_LIMITS.maxTags);
        const cleanCover =
          coverImageUrl && /^https?:\/\//.test(coverImageUrl.trim())
            ? coverImageUrl.trim()
            : null;
        const authorId = await mcpBlogAuthorId();
        if (!authorId) {
          return err("No Super Admin user exists yet; sign in once so a post has an author");
        }
        const base = slug?.trim()
          ? slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, BLOG_LIMITS.slug) || "blog-post"
          : blogSlug(cleanTitle, titleEn?.trim() || null);
        const finalSlug = await uniqueBlogSlug(base);
        const created = (await db.blogPost.create({
          data: {
            slug: finalSlug,
            titleBn: cleanTitle,
            titleEn: titleEn?.trim() || null,
            excerpt: cleanExcerpt,
            content: content as never,
            coverImageUrl: cleanCover,
            category: cleanCategory,
            authorName: normalizeAuthorName(authorName),
            tags: cleanTags,
            status: status as never,
            authorId,
            publishedAt: status === "PUBLISHED" ? new Date() : null,
          },
          include: { author: { select: { name: true, firstName: true, displayName: true } } },
        })) as BlogPostRow;
        await markStoredFilesAttached({
          urls: [created.coverImageUrl],
          content: created.content,
          attachedType: "BlogPost",
          attachedId: created.id,
        });
        await db.auditLog.create({
          data: {
            actorId: null,
            action: "blog.create",
            entityType: "BlogPost",
            entityId: created.id,
            details: { mcpKey: keyName, slug: finalSlug },
          },
        });
        return text({ ok: true, post: toBlogCard(created) });
      } catch (e) {
        return err(e instanceof Error ? e.message : "Create failed");
      }
    },
  );

  gatedTool("blog.publish")(
    "blog_post_publish",
    "Publish or unpublish a blog post by slug. publish=true (default) makes it public and sets publishedAt on first publish; publish=false returns it to DRAFT. Editing a published post never changes its status.",
    {
      slug: z.string().describe("Slug of the post"),
      publish: z.boolean().optional().default(true).describe("true to publish, false to unpublish"),
    },
    async ({ slug, publish }) => {
      try {
        const post = (await db.blogPost.findUnique({
          where: { slug },
          include: { author: { select: { name: true, firstName: true, displayName: true } } },
        })) as BlogPostRow | null;
        if (!post) return err(`No blog post with slug '${slug}'`);
        const target = publish ? "PUBLISHED" : "DRAFT";
        if (post.status === target) {
          return text({ ok: true, already: true, post: toBlogCard(post) });
        }
        const updated = (await db.blogPost.update({
          where: { id: post.id },
          data: publish
            ? { status: "PUBLISHED", publishedAt: post.publishedAt ?? new Date() }
            : { status: "DRAFT" },
          include: { author: { select: { name: true, firstName: true, displayName: true } } },
        })) as BlogPostRow;
        await markStoredFilesAttached({
          keys: [updated.coverStorageKey],
          urls: [updated.coverImageUrl],
          content: updated.content,
          attachedType: "BlogPost",
          attachedId: post.id,
        });
        await db.auditLog.create({
          data: {
            actorId: null,
            action: publish ? "blog.publish" : "blog.unpublish",
            entityType: "BlogPost",
            entityId: post.id,
            details: { mcpKey: keyName, slug },
          },
        });
        return text({ ok: true, post: toBlogCard(updated) });
      } catch (e) {
        return err(e instanceof Error ? e.message : "Publish failed");
      }
    },
  );

  return server;
}

/** MCP keys are not users, so a blog post created through MCP is
 *  authored by the first Super Admin (the site owner). */
async function mcpBlogAuthorId(): Promise<string | null> {
  const admin = await db.user.findFirst({
    where: { role: "SUPER_ADMIN" as never },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  return (admin as { id: string } | null)?.id ?? null;
}

/** First free slug: base, base-2, base-3, ... */
async function uniqueBlogSlug(base: string): Promise<string> {
  let slug = base;
  let n = 2;
  for (;;) {
    const existing = (await db.blogPost.findUnique({
      where: { slug },
      select: { id: true },
    })) as { id: string } | null;
    if (!existing) return slug;
    slug = `${base}-${n++}`;
  }
}
