// HatBadal — admin API documentation.
// GET /api/admin/docs — Super Admin only, unless a dynamic role
// grants documentation.view. A plain Admin never sees it.
// Serves ONLY the API reference (docs/api.md), split into sections
// by its ## headings and rendered to safe HTML. The plan/setup
// notes in docs/ stay in the repo for developers and are never
// listed or served here (13 Dec 2026). No public route links here.

import { promises as fs } from "node:fs";
import path from "node:path";
import { adminSession } from "@/lib/admin-guard";
import { docTitle, renderMarkdownSafe } from "@/lib/docs-markdown";

const API_DOC = path.join(process.cwd(), "docs", "api.md");

function sectionId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  const gate = await adminSession({ permission: "documentation.view" });
  if (!gate.ok) return gate.response;

  let text: string;
  try {
    text = await fs.readFile(API_DOC, "utf8");
  } catch {
    return Response.json(
      { error: "API documentation not found" },
      { status: 500 },
    );
  }

  // Split on ## headings. Everything before the first one (title +
  // intro) becomes the opening section.
  const parts = text.split(/^## /m);
  const intro = parts[0].trim();
  const sections: { id: string; title: string; html: string }[] = [];
  if (intro) {
    sections.push({
      id: "overview",
      title: "Overview",
      html: renderMarkdownSafe(intro),
    });
  }
  for (const part of parts.slice(1)) {
    const nl = part.indexOf("\n");
    const title = (nl === -1 ? part : part.slice(0, nl)).trim();
    if (!title) continue;
    sections.push({
      id: sectionId(title),
      title,
      html: renderMarkdownSafe(`## ${part}`),
    });
  }

  return Response.json({
    title: docTitle(text, "API Reference"),
    sections,
  });
}
