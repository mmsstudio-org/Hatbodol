// HatBodol — MCP expansion smoke test (13 Dec 2026).
// In-memory MCP servers with different permission sets prove the
// scope filtering, and a few tool calls prove validation runs
// before any database work. No live DB is needed in this VM;
// calls that reach the DB fail only with the Prisma client error.
// On the Mac with a live DB the same calls return real data.
//
// Run: npx tsx scripts/mcp-expansion-smoke.mts

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createMcpServer } from "@/lib/mcp-server";
import {
  ALL_MCP_SCOPES,
  DEFAULT_MCP_SCOPES,
  READ_MCP_SCOPES,
  effectiveMcpScopes,
  encodeMcpScopes,
  type McpScope,
} from "@/lib/mcp-scopes";

let failures = 0;
function check(label: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail ? ` - ${detail}` : ""}`);
  if (!ok) failures++;
}

async function toolNames(permissions: McpScope[]): Promise<string[]> {
  const server = createMcpServer("smoke", permissions);
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client(
    { name: "smoke", version: "0.1.0" },
    { capabilities: {} },
  );
  await client.connect(clientTransport);
  const tools = await client.listTools();
  await client.close();
  await server.close();
  return tools.tools.map((t) => t.name);
}

async function callTool(
  permissions: McpScope[],
  name: string,
  args: Record<string, unknown>,
): Promise<string> {
  const server = createMcpServer("smoke", permissions);
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client(
    { name: "smoke", version: "0.1.0" },
    { capabilities: {} },
  );
  await client.connect(clientTransport);
  const result = await client.callTool({ name, arguments: args });
  await client.close();
  await server.close();
  const r = result as { content?: { text?: string }[] };
  return r.content?.map((c) => c.text ?? "").join("\n") ?? "";
}

async function main(): Promise<void> {
  // Defaults: read on, serious off.
  check(
    "new key defaults are exactly the read scopes",
    JSON.stringify(DEFAULT_MCP_SCOPES) === JSON.stringify(READ_MCP_SCOPES),
    DEFAULT_MCP_SCOPES.join(", "),
  );
  check(
    "no serious scope in defaults",
    DEFAULT_MCP_SCOPES.every((s) => s.endsWith(".read")),
  );

  // Existing key stored before the expansion: old scopes kept,
  // new read scopes gained, new serious scopes stay off.
  const oldStored = [
    "locations.read",
    "locations.write",
    "blog.read",
    "blog.create",
  ];
  const effective = effectiveMcpScopes(oldStored);
  check(
    "existing key gains new read scopes",
    effective.includes("listings.read") &&
      effective.includes("users.read") &&
      effective.includes("audit.read") &&
      effective.includes("settings.read"),
  );
  check(
    "existing key keeps its stored serious scopes",
    effective.includes("locations.write") && effective.includes("blog.create"),
  );
  check(
    "existing key does not gain new serious scopes",
    !effective.includes("listings.delete") &&
      !effective.includes("push.broadcast") &&
      !effective.includes("settings.write") &&
      !effective.includes("gallery.write"),
  );
  check(
    "old read scope switched off stays off",
    !effectiveMcpScopes(["blog.create"]).includes("locations.read") &&
      !effectiveMcpScopes(["blog.create"]).includes("blog.read"),
  );
  // Switching a new read scope off stores a marker and sticks.
  const encoded = encodeMcpScopes(
    effective.filter((s) => s !== "users.read"),
  );
  check(
    "new read scope switched off stays off after encode",
    !effectiveMcpScopes(encoded).includes("users.read") &&
      effectiveMcpScopes(encoded).includes("listings.read"),
  );

  // Tool registration per permission set.
  const all = await toolNames(ALL_MCP_SCOPES);
  check("all scopes register 38 tools", all.length === 38, all.join(", "));
  const readOnly = await toolNames(DEFAULT_MCP_SCOPES);
  check(
    "read-only key registers 15 read tools",
    readOnly.length === 15,
    readOnly.join(", "),
  );
  check(
    "read-only key has no write or delete tools",
    !readOnly.includes("listing_delete") &&
      !readOnly.includes("push_broadcast") &&
      !readOnly.includes("site_settings_update") &&
      !readOnly.includes("gallery_create"),
  );
  const none = await toolNames([]);
  check("key with no scopes registers no tools", none.length === 0);

  // Validation before DB: these must fail with the validation
  // message even with no database in this VM.
  const settingsErr = await callTool(ALL_MCP_SCOPES, "site_settings_update", {
    key: "telegram_bot_token",
    value: "x",
  });
  check(
    "settings update refuses a TECHNICAL secret key",
    settingsErr.includes("not a BASIC setting"),
    settingsErr.slice(0, 140),
  );
  const galleryErr = await callTool(ALL_MCP_SCOPES, "gallery_create", {
    type: "VIDEO",
    titleBn: "পরীক্ষা",
    youtubeUrl: "https://example.com/not-youtube",
  });
  check(
    "gallery create refuses a non-YouTube video link",
    galleryErr.includes("YouTube"),
    galleryErr.slice(0, 140),
  );
  const publishErr = await callTool(["blog.update"], "blog_post_update", {
    slug: "anything",
    status: "PUBLISHED",
  });
  check(
    "blog update cannot publish without blog.publish",
    publishErr.includes("blog.publish"),
    publishErr.slice(0, 140),
  );
  const pushErr = await callTool(ALL_MCP_SCOPES, "push_broadcast", {
    title: "",
    body: "",
  });
  check(
    "push broadcast validates title and body first",
    pushErr.length > 0 && !pushErr.includes("Prisma"),
    pushErr.slice(0, 140),
  );
  const categoryErr = await callTool(ALL_MCP_SCOPES, "category_create", {
    labelBn: "",
    labelEn: "",
  });
  check(
    "category create requires both labels",
    categoryErr.includes("required"),
    categoryErr.slice(0, 140),
  );

  // A read call reaches the DB layer (real data on the Mac, the
  // Prisma client error in this VM, nothing else).
  const listOut = await callTool(DEFAULT_MCP_SCOPES, "listings_list", {
    status: "REVIEW",
    page: 1,
    perPage: 5,
  });
  check(
    "listings_list reaches the DB layer",
    listOut.includes("Prisma") || listOut.includes('"items"'),
    listOut.slice(0, 140),
  );

  if (failures > 0) {
    console.log(`${failures} check(s) FAILED`);
    process.exit(1);
  }
  console.log("All MCP expansion smoke checks passed.");
}

main().catch((e: unknown) => {
  console.error("Smoke test crashed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
