# HatBodol Blog — Plan (not built yet)

A blogging feature with rich text support, planned for after the
marketplace core is stable. This is a plan only; no BlogPost model
or editor code exists yet.

## Goal

- MMS Studio / HatBodol publishes guides and announcements in
  Bangla (and sometimes English): how to buy/sell safely, exam
  book guides, area guides for Mymensingh students.
- SEO-friendly, fast, same design system as the marketplace.

## Schema sketch (add to `prisma/schema.prisma` when building)

```
BlogPost {
  id, slug (unique), titleBn, titleEn?,
  excerpt, content (rich text JSON, see below),
  coverImageId? (ListingImage-style, upload or Drive),
  authorId (User, admin only), status (DRAFT | PUBLISHED),
  publishedAt?, createdAt, updatedAt
}
```

- Writing is admin-only (Admin / Super Admin). Readers need no login.
- `content` stores the editor's JSON document (not raw HTML), so
  rendering is controlled and XSS-safe.

## Rich text editor

- Use Tiptap (ProseMirror) with the same toolbar on desktop and
  mobile: bold/italic, headings, lists, links, quotes, images.
- Bangla typing must work (Hind Siliguri); no font switching
  inside the editor.
- Images go through the existing media pipeline (upload with
  client-side optimisation, or Google Drive link), same as
  listings. No base64 blobs in the document.

## Pages

- `/blog` — list, paginated with the shared Pagination component,
  newest first, search by title.
- `/blog/[slug]` — article page, same container width, serif
  titles, reading time, author, related posts.
- Admin: `/admin/blog` — list with Draft / Published filter,
  create/edit in the editor, publish/unpublish, delete.
  Pagination on the admin list too.

## Rules

- Same rules as the rest of the site: everything from the
  database, nothing hard-coded; container width, no max-w;
  Bangla-first copy; images in English where text is in the image.
- Posts are never auto-published: an admin publishes explicitly.
- Deleting a post keeps the audit log entry.

## MCP later

Once the blog exists, add MCP tools the same way locations were
added: `blog_post_create`, `blog_post_publish`,
`blog_post_list` — same key auth, same audit logging. The MCP
server is already in place (`src/lib/mcp-server.ts`); adding a
tool is one `server.tool(...)` call.
