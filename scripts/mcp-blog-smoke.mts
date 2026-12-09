// HatBodol — MCP blog smoke test (Batch 2 Step 5).
// Runs the MCP server in-memory (no HTTP, no live DB needed for the
// wiring checks) and calls blog_post_create with a real Tiptap JSON
// document, then blog_post_publish and blog_post_list.
//
// What it proves here (VM, Prisma client NOT generated, no DATABASE_URL):
//   - all 8 tools are registered, blog_post_create accepts the Tiptap
//     JSON in its input schema, and a VALID doc passes validation
//     (it fails only at the DB call), while an INVALID doc fails at
//     validation with the Tiptap error. That separates tool wiring
//     from the missing DB client.
//   - generateMcpKey + decryptMcpKey round-trip (cipher storage path).
//
// On the user's Mac (after `npx prisma db push` + seed, with a Super
// Admin signed in once), the same script runs end to end: the post
// is REALLY created as a DRAFT, published, and listed as published.
// Run: ENCRYPTION_KEY=$(openssl rand -hex 32) npx tsx scripts/mcp-blog-smoke.mts
// (ENCRYPTION_KEY is only needed for the cipher round-trip check.)

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createMcpServer } from "@/lib/mcp-server";
import { isValidTiptapDoc } from "@/lib/blog";
import { decryptMcpKey, generateMcpKey, hashMcpKey } from "@/lib/mcp-keys";

const SAMPLE_DOC = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "বই কেনার আগে যা দেখবেন" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "পুরোনো বই কেনার সময় " },
        { type: "text", marks: [{ type: "bold" }], text: "পাতা উল্টে দেখুন" },
        { type: "text", text: ", দাগ আছে কি না দেখুন।" },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: "প্রথমে দাম যাচাই করুন" }] }],
        },
        {
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: "তারপর সংস্করণ মিলিয়ে নিন" }] }],
        },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "বিস্তারিত পড়ুন " },
        {
          type: "text",
          marks: [{ type: "link", attrs: { href: "https://hatbodol.example/safety" } }],
          text: "নিরাপত্তা নির্দেশিকায়",
        },
        { type: "text", text: "।" },
      ],
    },
  ],
};

const DB_ONLY_FAILURES = ["Prisma", "prisma", "engine", "DATABASE_URL", "database"];

function toolText(result: unknown): string {
  const r = result as {
    content?: { type?: string; text?: string }[];
    isError?: boolean;
  };
  return r.content?.map((c) => c.text ?? "").join("\n") ?? "";
}

function isDbOnlyError(textOut: string): boolean {
  return DB_ONLY_FAILURES.some((s) => textOut.includes(s));
}

let failures = 0;
function check(label: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

async function main(): Promise<void> {
  // 0. Cipher round-trip (no DB): create -> encrypt -> decrypt.
  const { plain, hash, cipher } = generateMcpKey();
  check("generateMcpKey hash matches sha256 of plain", hashMcpKey(plain) === hash);
  check("decryptMcpKey(cipher) returns the plain key", decryptMcpKey(cipher) === plain);
  check("decryptMcpKey(null) is null (pre-reveal key)", decryptMcpKey(null) === null);

  // 1. Tiptap validation, direct.
  check("isValidTiptapDoc accepts the sample doc", isValidTiptapDoc(SAMPLE_DOC));
  check(
    "isValidTiptapDoc rejects a non-doc",
    !isValidTiptapDoc({ type: "paragraph", content: [] }),
  );

  // 2. In-memory MCP client + server.
  const server = createMcpServer("smoke-test");
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "smoke-test", version: "0.1.0" }, { capabilities: {} });
  await client.connect(clientTransport);

  const tools = await client.listTools();
  const names = tools.tools.map((t) => t.name);
  check("8 tools registered", names.length === 8, names.join(", "));
  for (const want of ["blog_post_create", "blog_post_publish", "blog_post_list"]) {
    check(`tool ${want} registered`, names.includes(want));
  }
  const createSchema = tools.tools.find((t) => t.name === "blog_post_create")
    ?.inputSchema as { properties?: Record<string, unknown> } | undefined;
  check(
    "blog_post_create schema accepts content (Tiptap JSON)",
    Boolean(createSchema?.properties && "content" in createSchema.properties),
  );

  // 3. Invalid doc must fail at VALIDATION, before any DB call.
  const bad = await client.callTool({
    name: "blog_post_create",
    arguments: {
      titleBn: "পরীক্ষা",
      excerpt: "পরীক্ষার পোস্ট",
      category: "গাইড",
      content: { type: "paragraph", content: [] },
    },
  });
  const badText = toolText(bad);
  check(
    "invalid Tiptap doc rejected with the Tiptap validation error",
    badText.includes("content must be a Tiptap document"),
    badText.slice(0, 120),
  );

  // 4. Valid rich-text doc: must pass validation and fail ONLY at DB.
  const slug = `smoke-test-blog-${Date.now()}`;
  const created = await client.callTool({
    name: "blog_post_create",
    arguments: {
      titleBn: "বই কেনার আগে যা দেখবেন",
      titleEn: "What to check before buying a used book",
      excerpt: "পুরোনো বই কেনার আগে পাতা, দাগ, সংস্করণ আর দাম যাচাই করে নিন।",
      category: "গাইড",
      tags: ["বই", "গাইড"],
      slug,
      content: SAMPLE_DOC,
    },
  });
  const createdText = toolText(created);
  const createdIsError = (created as { isError?: boolean }).isError === true;
  if (createdIsError) {
    check(
      "valid doc fails ONLY at the DB layer (no DB in this VM)",
      isDbOnlyError(createdText) &&
        !createdText.includes("content must be a Tiptap document"),
      createdText.slice(0, 200),
    );
    console.log("NOTE: live create/publish/list need the Mac (Prisma generate + db push).");
  } else {
    // Live DB present: the post really exists now.
    check("valid doc created a post (live DB)", true, createdText.slice(0, 200));
    const published = await client.callTool({
      name: "blog_post_publish",
      arguments: { slug, publish: true },
    });
    const pubText = toolText(published);
    check(
      "blog_post_publish published it",
      (published as { isError?: boolean }).isError !== true && pubText.includes("PUBLISHED"),
      pubText.slice(0, 200),
    );
    const listed = await client.callTool({
      name: "blog_post_list",
      arguments: { status: "published", limit: 50 },
    });
    const listText = toolText(listed);
    check(
      "blog_post_list shows it as published",
      (listed as { isError?: boolean }).isError !== true && listText.includes(slug),
      listText.slice(0, 200),
    );
  }

  // 5. Publish/list without a DB must also fail only at the DB layer.
  if (createdIsError) {
    const pub = await client.callTool({
      name: "blog_post_publish",
      arguments: { slug: "no-such-slug", publish: true },
    });
    check(
      "blog_post_publish fails only at the DB layer (no DB in this VM)",
      isDbOnlyError(toolText(pub)),
      toolText(pub).slice(0, 160),
    );
    const list = await client.callTool({
      name: "blog_post_list",
      arguments: { status: "published", limit: 10 },
    });
    check(
      "blog_post_list fails only at the DB layer (no DB in this VM)",
      isDbOnlyError(toolText(list)),
      toolText(list).slice(0, 160),
    );
  }

  await client.close();
  await server.close();
  if (failures > 0) {
    console.log(`${failures} check(s) FAILED`);
    process.exit(1);
  }
  console.log("All smoke checks passed.");
}

main().catch((e: unknown) => {
  console.error("Smoke test crashed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
