# HatBodol MCP Server

Model Context Protocol server for HatBodol, built on the official
`@modelcontextprotocol/sdk` (1.32.2). Tools start with locations
and grow from here: locations, then blog posts. The MCP server and
the admin REST API share one service (`src/lib/location-admin.ts`),
so both paths validate, renumber (A-Z) and audit exactly the same
way.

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
editable anytime in Admin > MCP Keys (name too). Changes take
effect on the very next request. Permission changes need the
Super Admin 2FA window and are audit-logged
(`mcp_key.permissions`, `mcp_key.rename`).

| Scope | Tools |
| --- | --- |
| `locations.read` | `locations_list` |
| `locations.write` | `location_create`, `location_update`, `location_toggle` |
| `locations.delete` | `location_delete` |
| `blog.read` | `blog_post_list` |
| `blog.create` | `blog_post_create` (drafts; creating directly as PUBLISHED also needs `blog.publish`) |
| `blog.publish` | `blog_post_publish` |

Tools outside a key's scopes are not registered for that key, so
they never appear in its tool list. Existing keys received every
scope when this shipped, so nothing broke. New keys default to
everything except `locations.delete`.

## Tools

| Tool | What it does (scope in the permissions table above) |
| --- | --- |
| `locations_list` | List children of a node. No `parentSlug` lists Divisions (A-Z). `includeDisabled` (default false) also returns disabled nodes; otherwise only effectively enabled ones. A disabled parent hides its children. |
| `location_create` | Create a location under `parentSlug` (omit for a Division). Level is the parent's direct child: Division > District > Upazila > Area. After Upazila comes Area, created manually — post offices are not a level. `slug` is auto-made from `nameEn` when omitted. |
| `location_update` | Rename (`nameBn` / `nameEn`) and/or toggle (`isEnabled`) a location by slug. Toggling a parent OFF hides its whole subtree everywhere until it is on again. Returns the affected descendant count. |
| `location_toggle` | Enable/disable by slug. Same as `location_update` with only `isEnabled`, kept as its own tool for one-call toggling. |
| `location_delete` | Delete by slug. Refuses when it has children (the error reports how many) unless `force: true`, which deletes the whole subtree. A Division deletes its districts, upazilas and areas. |
| `blog_post_list` | List blog posts, newest first. `status`: `published` (default), `draft` or `all`. `limit` 1–50 (default 10). Returns cards with slug, titles, excerpt, category, tags, author and reading time. |
| `blog_post_create` | Create a blog post. `titleBn`, `excerpt`, `category` and `content` (Tiptap JSON: `{ type: 'doc', content: [...] }`) are required. `titleEn`, `tags` (up to 10), `coverImageUrl`, `slug` are optional. `status` defaults to `DRAFT`. The post is authored by the first Super Admin, since an MCP key is not a user. |
| `blog_post_publish` | Publish or unpublish a post by slug. `publish: true` (default) makes it public and sets `publishedAt` on first publish; `publish: false` returns it to DRAFT. |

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
in-memory transport and checks the wiring: all 8 tools
registered, `blog_post_create` accepts the Tiptap JSON, an
invalid doc fails at validation, and a valid rich-text doc
passes validation and fails only at the DB call when no DB
exists. With a live DB it really creates, publishes and lists
the post. Run:

```bash
ENCRYPTION_KEY=$(openssl rand -hex 32) npx tsx scripts/mcp-blog-smoke.mts
```

## Blog notes

Blog tools follow the same rules as the admin blog UI: a new post
is a DRAFT until explicitly published, publishing is a separate
action, and editing a published post never changes its status.
Mutations are audit-logged with the key name as the actor
(`details.mcpKey`). Creating a post needs a Super Admin user to
exist (the first one to sign in becomes Super Admin), because a
post needs an author and an MCP key is not a user.

## Files

- `src/app/api/mcp/route.ts` — endpoint, auth, web-standard transport
- `src/lib/mcp-server.ts` — the server and its tools
- `src/lib/mcp-keys.ts` — key generation, hashing, validation
- `src/lib/location-admin.ts` — shared location service
- `src/lib/blog.ts` — blog helpers (slug, Tiptap validation, cards)
- `src/app/api/admin/mcp-keys/route.ts` and `[id]/route.ts` — key management API
- `src/app/api/admin/mcp-keys/[id]/reveal/route.ts` — key reveal API (Super Admin + TOTP, audit-logged)
- `src/app/admin/mcp-keys/` — admin UI (Super Admin only)
- `scripts/mcp-blog-smoke.mts` — in-memory MCP blog smoke test
- `prisma/schema.prisma` — `McpApiKey` (incl. `keyCipher`) and `BlogPost` models
