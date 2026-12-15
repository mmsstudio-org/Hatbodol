// HatBodol — MCP endpoint (Model Context Protocol, Streamable HTTP).
// POST /api/mcp is the MCP endpoint. GET / DELETE are also handled
// by the transport (SSE stream / session close).
//
// Authentication, two ways (either works):
//   1. URL-based:  /api/mcp?key=hb_mcp_...
//   2. Header-based: Authorization: Bearer hb_mcp_...
// Keys are created by a Super Admin only (Admin > MCP Keys). The
// plain key is shown once at creation and only its hash is stored.
// No key (or a disabled key) gets 401 before any MCP work runs.
//
// The transport is the SDK's web-standard one
// (WebStandardStreamableHTTPServerTransport), which takes a plain
// Web Request and returns a Response — the shape a Next.js Route
// Handler already speaks. Stateless mode (no session id), so every
// request is independent. Route Handlers are dynamic by default;
// do NOT add `dynamic = "force-dynamic"` here, it breaks the build
// with cacheComponents.

import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMcpServer } from "@/lib/mcp-server";
import { extractMcpKey, validateMcpKey } from "@/lib/mcp-keys";

async function handle(request: Request): Promise<Response> {
  const plain = extractMcpKey(request);
  const key = await validateMcpKey(plain);
  if (!key) {
    return Response.json(
      { error: "Unauthorized: a valid MCP key is required (?key= or Authorization: Bearer)" },
      { status: 401 },
    );
  }
  const server = createMcpServer(key.name, key.permissions);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    // JSON responses, not SSE: in stateless mode each request is a
    // single request/response. With SSE the body is a stream Next
    // consumes AFTER this handler returns, but the finally below
    // closes the server first, which emptied the stream (live bug:
    // 200 text/event-stream with an empty body). JSON mode buffers
    // the full response before handleRequest resolves.
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    const res = await transport.handleRequest(request);
    // A key can travel in the URL; never let a proxy cache the
    // response under a keyed URL (SEC-23).
    const headers = new Headers(res.headers);
    headers.set("Cache-Control", "no-store");
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  } finally {
    await server.close();
  }
}

export async function POST(request: Request) {
  return handle(request);
}

export async function GET(request: Request) {
  return handle(request);
}

export async function DELETE(request: Request) {
  return handle(request);
}
