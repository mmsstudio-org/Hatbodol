import type { Metadata } from "next";

export const metadata: Metadata = { title: "MCP Keys · Admin · হাতবদল" };

import McpKeysClient from "./_components/McpKeysClient";

export default function McpKeysPage() {
  const base = (process.env.NEXTAUTH_URL ?? "").trim().replace(/\/+$/, "");
  return <McpKeysClient configuredEndpoint={base ? `${base}/api/mcp` : ""} />;
}
