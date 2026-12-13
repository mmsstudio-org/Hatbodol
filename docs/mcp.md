# HatBodol MCP Server

Model Context Protocol server for HatBodol, built on the official
`@modelcontextprotocol/sdk` (1.32.2). There are 38 tools across
listings, blog, gallery, locations, users, reports, donations,
modules, categories, BASIC site settings, push broadcast,
dashboard stats and the audit log. MCP tools follow the same
validation, notification and Telegram side effects as the admin
panel, and every mutation is audit-logged with the key name.

## Endpoint

```
POST https://<your-domain>/api/mcp
```

Stateless Streamable HTTP (no session id). `GET` and `DELETE`
are also handled by the transport (SSE stream / session close).
Local dev: `http://localhost:3000/api/mcp`.

## Authentication — two ways

Keys are created by a **Super Admin only** in Admin > MCP Keys.
The plain key is shown **once** at creation; its SHA-256 hash is
stored for auth, and the plain key is also stored **encrypted**
with `ENCRYPTION_KEY` (`McpApiKey.keyCipher`) so a Super Admin can
re-view it later (see "Re-viewing a key" below).

**1. URL-based** (handy for clients that cannot set headers):

```
POST /api/mcp?key=hb_mcp_...
```

**2. Header-based** (preferred):

```
Authorization: Bearer hb_mcp_...
```

No key, or a disabled/revoked key, gets `401` before any MCP
work runs. Every mutation is written to the audit log with the
key name as the actor (`details.mcpKey`).

## Per-key permissions

Each key has its own permission scopes, chosen at creation and
editable anytime in Admin > MCP Keys (name too, grouped switches
with Bangla and English labels). Changes take effect on the very
next request. Permission changes need the Super Admin 2FA window
and are audit-logged (`mcp_key.permissions`, `mcp_key.rename`).

| Scope | Default | Tools |
| --- | --- | --- |
| `listings.read` | ON | `listings_list`, `listing_get`, `listings_stats` |
| `listings.review` | OFF | `listing_approve`, `listing_reject`, `listing_bulk_approve` |
| `listings.manage` | OFF | `listing_hide`, `listing_reactivate` |
| `listings.delete` | OFF | `listing_delete` |
| `blog.read` | ON | `blog_post_list` |
| `blog.create` | OFF | `blog_post_create` |
| `blog.publish` | OFF | `blog_post_publish` |
| `blog.update` | OFF | `blog_post_update` |
| `blog.delete` | OFF | `blog_post_delete` |
| `gallery.read` | ON | `gallery_list` |
| `gallery.write` | OFF | `gallery_create`, `gallery_update` |
| `gallery.delete` | OFF | `gallery_delete` |
| `locations.read` | ON | `locations_list` |
| `locations.write` | OFF | `location_create`, `location_update`, `location_toggle` |
| `locations.delete` | OFF | `location_delete` |
| `users.read` | ON | `users_list`, `user_get` |
| `reports.read` | ON | `reports_list` |
| `reports.manage` | OFF | `report_resolve` |
| `donations.read` | ON | `donations_list` |
| `modules.read` | ON | `modules_list` |
| `modules.manage` | OFF | `module_toggle` |
| `categories.read` | ON | `categories_list` |
| `categories.write` | OFF | `category_create`, `category_update` |
| `settings.read` | ON | `site_settings_get` |
| `settings.write` | OFF | `site_settings_update` |
| `push.broadcast` | OFF | `push_broadcast` |
| `stats.read` | ON | `dashboard_stats` |
| `audit.read` | ON | `audit_log_list` |

Read scopes are ON by default for every key. Serious scopes
(write, review, manage, create, publish, update, toggle,
broadcast, delete) are OFF by default; a Super Admin switches
them on per key in Admin > MCP Keys when needed. A brand new key
therefore starts with exactly the 12 read scopes and 15 read
tools, and nothing that changes data.

Existing keys: the read scopes added on 13 Dec 2026 are
implicit-on, so a key created before then gains the new read
tools automatically with no admin action, while every new
serious scope stays off until explicitly enabled. Scopes a key
already had stored are respected exactly, including the older
`locations.read` and `blog.read` switches and any serious scope
that was already on. Switching a new read scope off in the edit
modal stores an explicit `off:<scope>` marker in the same
permissions column, so it stays off; the admin UI and audit log
always show effective scopes, never the markers.

Tools outside a key's scopes are not registered for that key, so
they never appear in its tool list. A key with every scope off
answers `tools/list` with an empty list. Every list tool is
paginated with `page` and `perPage` and returns `total` and
`totalPages` alongside `items`. Every mutation is audit-logged
with the key name in `details.mcpKey`.

Read tools are admin views: `users_list`, `user_get` and
`listing_get` include seller and user email and phone, the same
as the admin panel. Treat a read key as sensitive even though it
cannot change anything. There is deliberately no tool to change
a user role, ban or suspend a user, verify a donation, or read
or write TECHNICAL settings or any credential.

## Tools

| Tool | Scope | What it does |
| --- | --- | --- |
| `listings_list` | `listings.read` | Listings in any status (`ACTIVE`, `REVIEW`, `RESERVED`, `SOLD`, `ASSUMED_SOLD`, `EXPIRED`, `HIDDEN`, `REJECTED`, `all`), search, area, module, category and seller filters, paginated |
| `listing_get` | `listings.read` | Full detail by id or slug: description, images, area chain, seller contact, counts |
| `listings_stats` | `listings.read` | Counts by status and module, created last 24h, 7d and 30d |
| `listing_approve` | `listings.review` | Approve a `REVIEW` listing; seller notified, Telegram message updated, channel post when enabled |
| `listing_reject` | `listings.review` | Reject a `REVIEW` listing with an optional reason; seller notified, Telegram updated |
| `listing_bulk_approve` | `listings.review` | Approve up to 50 `REVIEW` listings by id; non-review ids are skipped and reported |
| `listing_hide` | `listings.manage` | Hide a listing (`HIDDEN`, leaves the public feed) |
| `listing_reactivate` | `listings.manage` | Reactivate a `HIDDEN` listing back to `ACTIVE` |
| `listing_delete` | `listings.delete` | Permanently delete a listing and its image files from their original providers |
| `blog_post_list` | `blog.read` | Blog posts by status (`published`, `draft`, `all`), paginated; `limit` kept as a `perPage` alias |
| `blog_post_create` | `blog.create` | Create a post from Tiptap JSON, draft by default; direct publish also needs `blog.publish`. Optional `authorName` overrides the displayed byline (ownership stays with the first Super Admin) |
| `blog_post_publish` | `blog.publish` | Publish or unpublish by slug |
| `blog_post_update` | `blog.update` | Edit fields by slug or id, stable slug unless `newSlug`; `authorName` sets the byline override, empty or null clears it; `status: DRAFT` unpublishes, `PUBLISHED` also needs `blog.publish` |
| `blog_post_delete` | `blog.delete` | Delete a post and its cover image file |
| `gallery_list` | `gallery.read` | Gallery photos and videos, visible and hidden, manual order, paginated |
| `gallery_create` | `gallery.write` | Add a photo by URL or a YouTube video, title and BN/EN description (Tiptap JSON or plain text) |
| `gallery_update` | `gallery.write` | Edit, show or hide (`isPublished`), set `sortOrder`, or move up/down |
| `gallery_delete` | `gallery.delete` | Delete an item and its photo file |
| `locations_list` | `locations.read` | Divisions, or one node's children, paginated |
| `location_create` | `locations.write` | Create a location under a parent slug |
| `location_update` | `locations.write` | Rename and/or toggle a location by slug |
| `location_toggle` | `locations.write` | Enable or disable a location by slug |
| `location_delete` | `locations.delete` | Delete a location, optionally its whole subtree with `force` |
| `users_list` | `users.read` | Users with search, role, phone, phone-verified and suspended filters, paginated |
| `user_get` | `users.read` | One user by id or email with counts; read only |
| `reports_list` | `reports.read` | Reports by status and priority, paginated, with open count |
| `report_resolve` | `reports.manage` | Resolve as `ACTION_TAKEN` or `DISMISSED` (reporter notified), or `ESCALATED` |
| `donations_list` | `donations.read` | Donations with search and status filter, paginated, plus verified 7 and 30 day totals |
| `modules_list` | `modules.read` | Module flags, lock state, scope and area counts, paginated |
| `module_toggle` | `modules.manage` | Turn a module on or off (books locked on), optional area scope |
| `categories_list` | `categories.read` | All categories with active listing counts, paginated |
| `category_create` | `categories.write` | Create a category; key auto-made from the English label when omitted |
| `category_update` | `categories.write` | Edit labels, order and enabled state by key or id; the key never changes |
| `site_settings_get` | `settings.read` | BASIC settings only, never credentials or TECHNICAL settings |
| `site_settings_update` | `settings.write` | Update BASIC settings, validated, audit-logged, cache purged |
| `push_broadcast` | `push.broadcast` | Push notification to every device through the `all_users` topic |
| `dashboard_stats` | `stats.read` | Dashboard numbers for 7 or 30 days, sales by day, top areas, recent activity |
| `audit_log_list` | `audit.read` | Audit entries by kind prefix, range and search, paginated |

Location notes: the hierarchy is Division > District > Upazila >
Area, created manually after Upazila; post offices are not a
level. Toggling a parent OFF hides its whole subtree everywhere.
`location_delete` refuses when the node has children unless
`force: true` deletes the whole subtree.

Blog notes: a new post is a DRAFT until explicitly published,
publishing is a separate scope, and editing never changes status
unless `status` is given to `blog_post_update`. Posts created
through MCP are authored by the first Super Admin, since a key is
not a user. Content is Tiptap JSON
(`{ type: 'doc', content: [...] }`).

Gallery notes: videos are YouTube only; photos are added by
public URL. Descriptions accept Tiptap JSON or plain text (plain
text becomes paragraphs). Replacing or deleting a photo removes
the old file from its original storage provider.

Settings notes: only BASIC keys (titles, headlines, colours,
logo and favicon URLs, social links, donation texts, meetup
points) can be read or written. TECHNICAL settings and every
credential are refused by name, even with `settings.write`.

## Example — Claude Desktop config

```json
{
  "mcpServers": {
    "hatbodol": {
      "url": "https://studio.hatbodol.example/api/mcp?key=hb_mcp_...",
      "transport": { "type": "http" }
    }
  }
}
```

Or with a header (clients that support it):

```json
{
  "mcpServers": {
    "hatbodol": {
      "url": "https://studio.hatbodol.example/api/mcp",
      "transport": { "type": "http" },
      "headers": { "Authorization": "Bearer hb_mcp_..." }
    }
  }
}
```

## Example — curl

```bash
# List divisions
curl -X POST "https://<domain>/api/mcp" \
  -H "Authorization: Bearer hb_mcp_..." \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## Re-viewing a key

A Super Admin can re-view a key:

1. Admin > MCP Keys, click the eye icon on the key's row.
2. If the 15-minute TOTP window has expired, enter the 6-digit
   authenticator code; the reveal retries automatically.
3. The plain key appears under the row, with a Copy button and a
   hide button. Close it when done; it is not stored in the page.

Rules: `POST /api/admin/mcp-keys/[id]/reveal`, Super Admin only
(403 otherwise), TOTP window required (403 `needTwoFactor` when
expired), audit-logged as `mcp_key.reveal` (the plain key is never
written to the log). Auth still uses the SHA-256 hash only; the
cipher is only for reveal.

## Local test

```bash
npm run dev
# in another terminal, with a key created in Admin > MCP Keys:
npx @modelcontextprotocol/inspector
# connect to http://localhost:3000/api/mcp?key=hb_mcp_...
```

## Blog test — MCP Inspector (Mac, local dev)

`blog_post_create` with rich text, end to end. Needs `npx prisma
db push` + seed done first, and a Super Admin signed in once (the
first user to sign in becomes Super Admin; MCP posts are authored
by them).

```bash
npm run dev
# in another terminal, with a key created in Admin > MCP Keys:
npx @modelcontextprotocol/inspector
# connect to http://localhost:3000/api/mcp?key=hb_mcp_...
```

1. In the Inspector, open the **Tools** tab and run
   `blog_post_create` with the arguments below. Expect
   `ok: true` and a post card with `status: "DRAFT"` and the slug
   `boi-kenar-age-ja-dekhben`.
2. Run `blog_post_publish` with `{ "slug": "boi-kenar-age-ja-dekhben", "publish": true }`.
   Expect `ok: true` and `status: "PUBLISHED"`.
3. Run `blog_post_list` with `{ "status": "published", "limit": 10 }`.
   Expect the post in the list with its slug, titles, excerpt,
   category, tags and reading time.
4. Check the site: `/blog/boi-kenar-age-ja-dekhben` shows the
   heading, bold text, list and link from the Tiptap document.
5. Admin > Audit Log shows `blog.create` and `blog.publish`
   with the key name.

Sample `blog_post_create` arguments (heading, paragraph with
bold, bullet list, link):

```json
{
  "titleBn": "বই কেনার আগে যা দেখবেন",
  "titleEn": "What to check before buying a used book",
  "excerpt": "পুরোনো বই কেনার আগে পাতা, দাগ, সংস্করণ আর দাম যাচাই করে নিন।",
  "category": "গাইড",
  "tags": ["বই", "গাইড"],
  "slug": "boi-kenar-age-ja-dekhben",
  "content": {
    "type": "doc",
    "content": [
      {
        "type": "heading",
        "attrs": { "level": 2 },
        "content": [{ "type": "text", "text": "বই কেনার আগে যা দেখবেন" }]
      },
      {
        "type": "paragraph",
        "content": [
          { "type": "text", "text": "পুরোনো বই কেনার সময় " },
          { "type": "text", "marks": [{ "type": "bold" }], "text": "পাতা উল্টে দেখুন" },
          { "type": "text", "text": ", দাগ আছে কি না দেখুন।" }
        ]
      },
      {
        "type": "bulletList",
        "content": [
          {
            "type": "listItem",
            "content": [
              { "type": "paragraph", "content": [{ "type": "text", "text": "প্রথমে দাম যাচাই করুন" }] }
            ]
          },
          {
            "type": "listItem",
            "content": [
              { "type": "paragraph", "content": [{ "type": "text", "text": "তারপর সংস্করণ মিলিয়ে নিন" }] }
            ]
          }
        ]
      },
      {
        "type": "paragraph",
        "content": [
          { "type": "text", "text": "বিস্তারিত পড়ুন " },
          {
            "type": "text",
            "marks": [{ "type": "link", "attrs": { "href": "https://hatbodol.example/safety" } }],
            "text": "নিরাপত্তা নির্দেশিকায়"
          },
          { "type": "text", "text": "।" }
        ]
      }
    ]
  }
}
```

### In-memory smoke test (no DB needed)

`scripts/mcp-blog-smoke.mts` runs the same tools over an
in-memory transport and checks the wiring: all 38 tools
registered, `blog_post_create` accepts the Tiptap JSON, an
invalid doc fails at validation, and a valid rich-text doc
passes validation and fails only at the DB call when no DB
exists. With a live DB it really creates, publishes and lists
the post. Run:

```bash
ENCRYPTION_KEY=$(openssl rand -hex 32) npx tsx scripts/mcp-blog-smoke.mts
```

`scripts/mcp-expansion-smoke.mts` checks the permission model
in-memory: read-on defaults, existing keys gaining new read
scopes but no new serious scopes, switching a new read scope off
sticking, tool counts per permission set (38 all, 15 read-only,
0 none), and validation-before-database errors for settings,
gallery, blog publish, push and category calls.

```bash
npx tsx scripts/mcp-expansion-smoke.mts
```

## Files

- `src/app/api/mcp/route.ts` — endpoint, auth, web-standard transport
- `src/lib/mcp-server.ts`: the server, location and blog tools
- `src/lib/mcp-scopes.ts`: scope catalogue and default policy
- `src/lib/mcp-toolkit.ts`: shared tool helpers
- `src/lib/mcp-tools-listings.ts`: listing tools
- `src/lib/mcp-tools-content.ts`: blog update/delete, gallery tools
- `src/lib/mcp-tools-admin.ts`: users, reports, donations, modules, categories
- `src/lib/mcp-tools-system.ts`: settings, push, stats, audit tools
- `src/lib/mcp-keys.ts` — key generation, hashing, validation
- `src/lib/location-admin.ts` — shared location service
- `src/lib/blog.ts` — blog helpers (slug, Tiptap validation, cards)
- `src/app/api/admin/mcp-keys/route.ts` and `[id]/route.ts` — key management API
- `src/app/api/admin/mcp-keys/[id]/reveal/route.ts` — key reveal API (Super Admin + TOTP, audit-logged)
- `src/app/admin/mcp-keys/` — admin UI (Super Admin only)
- `scripts/mcp-blog-smoke.mts` — in-memory MCP blog smoke test
- `scripts/mcp-expansion-smoke.mts`: scope filtering and validation smoke test
- `prisma/schema.prisma` — `McpApiKey` (incl. `keyCipher`) and `BlogPost` models
