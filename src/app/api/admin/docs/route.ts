// HatBodol — admin docs viewer API.
// GET /api/admin/docs?doc=batch2-plan.md — Admin / Super Admin only
// (adminSession, server-side). Lists docs/*.md from the repo and
// renders the selected file to safe HTML at request time. The slug
// must match the listed file names exactly, so no path outside the
// docs folder can be read. No public route links here.

import { promises as fs } from "node:fs";
import path from "node:path";
import { adminSession } from "@/lib/admin-guard";
import { docTitle, renderMarkdownSafe } from "@/lib/docs-markdown";

const DOCS_DIR = path.join(process.cwd(), "docs");
const SLUG = /^[a-z0-9][a-z0-9-]*\.md$/;

export async function GET(request: Request) {
  const gate = await adminSession();
  if (!gate.ok) return gate.response;
  const { searchParams } = new URL(request.url);
  const wanted = searchParams.get("doc") ?? "";

  let names: string[];
  try {
    names = (await fs.readdir(DOCS_DIR))
      .filter((n) => n.endsWith(".md"))
      .sort();
  } catch {
    return Response.json({ error: "Docs folder not found" }, { status: 500 });
  }
  if (names.length === 0) {
    return Response.json({ files: [], selected: null, html: "" });
  }
  const selected =
    wanted && SLUG.test(wanted) && names.includes(wanted) ? wanted : names[0];

  const files: { slug: string; title: string }[] = [];
  for (const name of names) {
    try {
      const text = await fs.readFile(path.join(DOCS_DIR, name), "utf8");
      files.push({ slug: name, title: docTitle(text, name.replace(/\.md$/, "")) });
    } catch {
      files.push({ slug: name, title: name.replace(/\.md$/, "") });
    }
  }
  let html = "";
  try {
    const text = await fs.readFile(path.join(DOCS_DIR, selected), "utf8");
    html = renderMarkdownSafe(text);
  } catch {
    return Response.json({ error: "Could not read the doc" }, { status: 500 });
  }
  return Response.json({ files, selected, html });
}
