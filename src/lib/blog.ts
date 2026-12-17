import { effectiveDisplayName } from "@/lib/display-name";
// HatBadal — blog helpers (Phase 5).
// `content` stores the Tiptap JSON document (not raw HTML), so rendering
// is controlled and XSS-safe. The generated Prisma client in this repo
// carries no model types (prisma generate cannot run in this VM), so
// rows are typed with structural interfaces and cast at the call site,
// the same pattern the existing libs use.

export interface BlogPostRow {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string | null;
  excerpt: string;
  content: unknown;
  coverImageUrl: string | null;
  coverStorageKey?: string | null;
  coverProviderId?: string | null;
  coverSizeBytes?: number | null;
  category: string;
  tags: string[];
  status: string;
  authorId: string;
  authorName?: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  author?: {
    name: string | null;
    firstName: string | null;
    displayName?: string | null;
  } | null;
}

export interface ApiBlogCard {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string | null;
  excerpt: string;
  coverImageUrl: string | null;
  category: string;
  tags: string[];
  authorName: string | null;
  /** Raw override, for the admin editor. Public pages use authorName. */
  authorNameOverride: string | null;
  readingMinutes: number;
  status: string;
  publishedAt: string | null;
  createdAt: string;
}

export interface ApiBlogPost extends ApiBlogCard {
  content: unknown;
  related: ApiBlogCard[];
}

/** Slug from the English title when there is one, else the Bangla
 *  title's Latin letters; Bangla-only titles fall back to "blog-post"
 *  and the caller appends a suffix on collision. */
export function blogSlug(titleBn: string, titleEn?: string | null): string {
  const base = (titleEn?.trim() || titleBn).trim();
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "blog-post";
}

/** A Tiptap document must be { type: "doc", content: [...] }. */
export function isValidTiptapDoc(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") return false;
  const doc = value as Record<string, unknown>;
  return doc.type === "doc" && Array.isArray(doc.content);
}

/** Plain text of a Tiptap document, for reading time and search. */
export function tiptapText(content: unknown): string {
  const parts: string[] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const n = node as Record<string, unknown>;
    if (typeof n.text === "string") parts.push(n.text);
    if (Array.isArray(n.content)) n.content.forEach(walk);
  };
  walk(content);
  return parts.join(" ");
}

/** Reading time in minutes, ~200 words per minute, minimum 1. */
export function readingMinutes(content: unknown): number {
  const words = tiptapText(content).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function toBlogCard(row: BlogPostRow): ApiBlogCard {
  return {
    id: row.id,
    slug: row.slug,
    titleBn: row.titleBn,
    titleEn: row.titleEn,
    excerpt: row.excerpt,
    coverImageUrl: row.coverImageUrl,
    category: row.category,
    tags: row.tags ?? [],
    authorName:
      row.authorName?.trim() ||
      effectiveDisplayName(row.author ?? {}) ||
      null,
    authorNameOverride: row.authorName ?? null,
    readingMinutes: readingMinutes(row.content),
    status: row.status,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toBlogPost(row: BlogPostRow, related: BlogPostRow[]): ApiBlogPost {
  return {
    ...toBlogCard(row),
    content: row.content,
    related: related.map(toBlogCard),
  };
}

/** Normalize an author-name override: trimmed, empty clears it. */
export function normalizeAuthorName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/\s+/g, " ").trim();
  return clean || null;
}
