import type { Metadata } from "next";

export const metadata: Metadata = { title: "MCP Keys · Admin · হাতবদল" };

import McpKeysClient from "./_components/McpKeysClient";

// This page is a client component behind AdminShell's client-side
// role gate, so it cannot take part in instant navigation: without
// this opt-out Next.js reports the segment as dropped from
// instant-navigation validation at runtime (same as /admin).
export const instant = false;

export default function McpKeysPage() {
  const base = (process.env.NEXTAUTH_URL ?? "").trim().replace(/\/+$/, "");
  return <McpKeysClient configuredEndpoint={base ? `${base}/api/mcp` : ""} />;
}
