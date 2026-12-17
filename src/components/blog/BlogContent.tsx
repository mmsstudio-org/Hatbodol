// HatBadal — render a stored Tiptap JSON document as React (Phase 5).
// Only the node/mark types the admin editor can produce are rendered,
// so no raw HTML ever reaches the page. Unknown nodes are skipped.

import type { ReactNode } from "react";
import {
  imageStyle,
  sanitizeHexColor,
  mediaFloatClass,
  mediaWrapperStyle,
  youtubeEmbedUrl,
} from "@/lib/rich-text-shared";

type TiptapNode = {
  type?: string;
  attrs?: Record<string, unknown>;
  marks?: { type?: string; attrs?: Record<string, unknown> }[];
  text?: string;
  content?: TiptapNode[];
};

function renderMarks(node: TiptapNode, key: string): ReactNode {
  let out: ReactNode = node.text ?? "";
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") out = <strong key={key}>{out}</strong>;
    else if (mark.type === "italic") out = <em key={key}>{out}</em>;
    else if (mark.type === "strike") out = <s key={key}>{out}</s>;
    else if (mark.type === "code") out = <code key={key}>{out}</code>;
    else if (mark.type === "underline") out = <u key={key}>{out}</u>;
    else if (mark.type === "textStyle") {
      const color = sanitizeHexColor(mark.attrs?.color);
      if (color) out = <span key={key} style={{ color }}>{out}</span>;
    }
    else if (mark.type === "link") {
      const href =
        typeof mark.attrs?.href === "string" ? mark.attrs.href : "";
      if (!/^https?:\/\//.test(href) && !href.startsWith("/")) continue;
      out = (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer">
          {out}
        </a>
      );
    }
  }
  return out;
}

function renderNode(node: TiptapNode, key: string): ReactNode {
  const children = (node.content ?? []).map((c, i) => renderNode(c, `${key}-${i}`));
  switch (node.type) {
    case "text":
      return <span key={key}>{renderMarks(node, key)}</span>;
    case "paragraph":
      return <p key={key}>{children}</p>;
    case "heading": {
      const level = node.attrs?.level === 3 ? 3 : 2;
      return level === 3 ? <h3 key={key}>{children}</h3> : <h2 key={key}>{children}</h2>;
    }
    case "bulletList":
      return <ul key={key}>{children}</ul>;
    case "orderedList":
      return <ol key={key}>{children}</ol>;
    case "listItem":
      return <li key={key}>{children}</li>;
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;
    case "horizontalRule":
      return <hr key={key} />;
    case "hardBreak":
      return <br key={key} />;
    case "image": {
      const src = typeof node.attrs?.src === "string" ? node.attrs.src : "";
      if (!src) return null;
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={key}
          src={src}
          alt={alt}
          loading="lazy"
          className={mediaFloatClass(node.attrs?.align)}
          style={imageStyle(node.attrs?.widthPercent, node.attrs?.align)}
        />
      );
    }
    case "youtube": {
      const src = youtubeEmbedUrl(node.attrs?.videoId);
      if (!src) return null;
      return (
        <div key={key} className={mediaFloatClass(node.attrs?.align)} style={mediaWrapperStyle(node.attrs?.widthPercent, node.attrs?.align)}>
          <iframe
            src={src}
            title="YouTube video"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            style={{ width: "100%", height: "100%", border: 0, borderRadius: 8 }}
          />
        </div>
      );
    }
    default:
      return null;
  }
}

export function BlogContent({ content }: { content: unknown }) {
  const doc = content as TiptapNode | null;
  if (!doc || doc.type !== "doc" || !Array.isArray(doc.content)) {
    return <p className="text-muted">এই লেখাটি এখন পড়া যাচ্ছে না।</p>;
  }
  return <>{doc.content.map((n, i) => renderNode(n, `n-${i}`))}</>;
}
