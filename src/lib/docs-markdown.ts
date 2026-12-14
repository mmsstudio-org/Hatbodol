// HatBodol — tiny safe Markdown renderer for the admin API docs
// viewer. Server-side only: docs/api.md is read from the repo at
// request time and rendered to HTML. No new dependency: the
// renderer escapes all raw HTML first, then converts a small
// subset (headings, lists, tables, code fences, bold / italic /
// inline code / http links). Anything outside that subset stays
// plain escaped text.

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineMd(s: string): string {
  const esc = escapeHtml(s);
  return esc
    .replace(/`([^`]+)`/g, '<code class="bg-surface2 rounded px-1 py-0.5 text-[13px]">$1</code>')
    .replace(
      /\*\*([^*]+)\*\*/g,
      "<strong>$1</strong>",
    )
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noreferrer" class="text-accent underline underline-offset-2">$1</a>',
    );
}

const H1 = "font-serif font-bold text-[24px] leading-snug mt-6 mb-3 first:mt-0";
const H2 = "font-serif font-bold text-[19px] leading-snug mt-6 mb-2";
const H3 = "font-semibold text-[16px] leading-snug mt-5 mb-2";
const P = "text-[15px] leading-relaxed mb-3";
const UL = "list-disc pl-6 mb-3 grid gap-1 text-[15px] leading-relaxed";
const OL = "list-decimal pl-6 mb-3 grid gap-1 text-[15px] leading-relaxed";
const LI = "leading-relaxed";
const PRE =
  "bg-surface2 border border-line rounded-lg p-3 mb-3 overflow-x-auto text-[13px] leading-relaxed";
const TABLE_WRAP = "overflow-x-auto mb-4 border border-line rounded-lg";
const TABLE = "w-full text-[13.5px] leading-relaxed border-collapse";
const TH =
  "text-left font-semibold bg-surface2 px-3 py-2 border-b border-line whitespace-nowrap";
const TD = "px-3 py-2 border-b border-line align-top";

/** Split one markdown table row into trimmed cells. */
function tableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|[\s:|-]+\|\s*$/.test(line) && line.includes("-");
}

/** Render Markdown text to a safe HTML string. */
export function renderMarkdownSafe(md: string): string {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;
  let inFence = false;
  let fenceBuf: string[] = [];
  let list: "ul" | "ol" | null = null;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length > 0) {
      out.push(`<p class="${P}">${inlineMd(para.join(" "))}</p>`);
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      out.push(`</${list}>`);
      list = null;
    }
  };

  while (i < lines.length) {
    const line = lines[i];
    i += 1;
    if (inFence) {
      if (line.trim().startsWith("```")) {
        out.push(
          `<pre class="${PRE}"><code>${escapeHtml(fenceBuf.join("\n"))}</code></pre>`,
        );
        fenceBuf = [];
        inFence = false;
      } else {
        fenceBuf.push(line);
      }
      continue;
    }
    if (line.trim().startsWith("```")) {
      flushPara();
      flushList();
      inFence = true;
      continue;
    }
    if (
      line.trim().startsWith("|") &&
      i < lines.length &&
      isTableSeparator(lines[i])
    ) {
      flushPara();
      flushList();
      const head = tableCells(line);
      i += 1; // separator row
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(tableCells(lines[i]));
        i += 1;
      }
      const thead = head
        .map((c) => `<th class="${TH}">${inlineMd(c)}</th>`)
        .join("");
      const tbody = rows
        .map(
          (r) =>
            `<tr>${head
              .map((_, ci) => `<td class="${TD}">${inlineMd(r[ci] ?? "")}</td>`)
              .join("")}</tr>`,
        )
        .join("");
      out.push(
        `<div class="${TABLE_WRAP}"><table class="${TABLE}"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`,
      );
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      flushPara();
      flushList();
      const level = heading[1].length;
      const cls = level === 1 ? H1 : level === 2 ? H2 : H3;
      out.push(`<h${level} class="${cls}">${inlineMd(heading[2].trim())}</h${level}>`);
      continue;
    }
    const ulItem = /^\s*[-*]\s+(.*)$/.exec(line);
    const olItem = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (ulItem || olItem) {
      flushPara();
      const kind = ulItem ? "ul" : "ol";
      const text = (ulItem ?? olItem)?.[1] ?? "";
      if (list !== kind) {
        flushList();
        list = kind;
        out.push(`<${kind} class="${kind === "ul" ? UL : OL}">`);
      }
      out.push(`<li class="${LI}">${inlineMd(text.trim())}</li>`);
      continue;
    }
    if (line.trim() === "") {
      flushPara();
      flushList();
      continue;
    }
    if (line.trim() === "---" || line.trim() === "***") {
      flushPara();
      flushList();
      out.push('<hr class="border-line my-4" />');
      continue;
    }
    flushList();
    para.push(line.trim());
  }
  if (inFence) {
    out.push(
      `<pre class="${PRE}"><code>${escapeHtml(fenceBuf.join("\n"))}</code></pre>`,
    );
  }
  flushPara();
  flushList();
  return out.join("\n");
}

/** First "# " heading of a doc, or the file name without .md. */
export function docTitle(md: string, fallback: string): string {
  const m = /^#\s+(.+)$/m.exec(md);
  return m ? m[1].trim() : fallback;
}
