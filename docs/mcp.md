# HatBodol MCP Server

Model Context Protocol server for HatBodol, built on the official
`@modelcontextprotocol/sdk` (1.32.2). Tools start with locations
and grow from here. The MCP server and the admin REST API share
one service (`src/lib/location-admin.ts`), so both paths validate,
renumber (A-Z) and audit exactly the same way.

## Endpoint

```
POST https://<your-domain>/api/mcp
```

Stateless Streamable HTTP (no session id). `GET` and `DELETE`
are also handled by the transport (SSE stream / session close).
Local dev: `http://localhost:3000/api/mcp`.

## Authentication — two ways

Keys are created by a **Super Admin only** in Admin > MCP Keys.
The plain key is shown **once** at creation; only its SHA-256
hash is stored in the database (`McpApiKey`).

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

## Tools

| Tool | What it does |
| --- | --- |
| `locations_list` | List children of a node. No `parentSlug` lists Divisions (A-Z). `includeDisabled` (default false) also returns disabled nodes; otherwise only effectively enabled ones. A disabled parent hides its children. |
| `location_create` | Create a location under `parentSlug` (omit for a Division). Level is the parent's direct child: Division > District > Upazila > Area. After Upazila comes Area, created manually — post offices are not a level. `slug` is auto-made from `nameEn` when omitted. |
| `location_update` | Rename (`nameBn` / `nameEn`) and/or toggle (`isEnabled`) a location by slug. Toggling a parent OFF hides its whole subtree everywhere until it is on again. Returns the affected descendant count. |
| `location_toggle` | Enable/disable by slug. Same as `location_update` with only `isEnabled`, kept as its own tool for one-call toggling. |
| `location_delete` | Delete by slug. Refuses when it has children (the error reports how many) unless `force: true`, which deletes the whole subtree. A Division deletes its districts, upazilas and areas. |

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

## Local test

```bash
npm run dev
# in another terminal, with a key created in Admin > MCP Keys:
npx @modelcontextprotocol/inspector
# connect to http://localhost:3000/api/mcp?key=hb_mcp_...
```

## Files

- `src/app/api/mcp/route.ts` — endpoint, auth, web-standard transport
- `src/lib/mcp-server.ts` — the server and its tools
- `src/lib/mcp-keys.ts` — key generation, hashing, validation
- `src/lib/location-admin.ts` — shared location service
- `src/app/api/admin/mcp-keys/route.ts` and `[id]/route.ts` — key management API
- `src/app/admin/mcp-keys/` — admin UI (Super Admin only)
- `prisma/schema.prisma` — `McpApiKey` model
