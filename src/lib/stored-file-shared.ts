// HatBodol — orphan upload tracking, pure helpers.
// Used by src/lib/storage.ts (mark attached on save),
// src/lib/cleanup.ts (delete stale pending uploads) and the
// smoke test. No database or storage calls live here.

export const DEFAULT_ORPHAN_UPLOAD_HOURS = 24;
export const ORPHAN_UPLOAD_HOURS_MIN = 0; // 0 turns orphan cleanup off
export const ORPHAN_UPLOAD_HOURS_MAX = 720; // 30 days

const HOUR_MS = 60 * 60 * 1000;

/** Clamp the admin-set orphan hours into 0..720. 0 means off.
 *  Unset or malformed values fall back to the default (24). */
export function clampOrphanUploadHours(raw: unknown): number {
  const n = typeof raw === "string" ? Number(raw) : (raw as number);
  if (!Number.isFinite(n)) return DEFAULT_ORPHAN_UPLOAD_HOURS;
  return Math.min(
    ORPHAN_UPLOAD_HOURS_MAX,
    Math.max(ORPHAN_UPLOAD_HOURS_MIN, Math.round(n)),
  );
}

/** Pending uploads created before this moment are orphan-due.
 *  Null when orphan cleanup is off (0 hours). */
export function orphanCutoff(now: Date, hours: number): Date | null {
  if (hours <= 0) return null;
  return new Date(now.getTime() - hours * HOUR_MS);
}

export function isOrphanDue(
  createdAt: Date,
  now: Date,
  hours: number,
): boolean {
  const cutoff = orphanCutoff(now, hours);
  return cutoff !== null && createdAt.getTime() < cutoff.getTime();
}

const URL_RE = /https?:\/\/[^\s"'<>\\]+/g;

/** Every http(s) URL inside a rich-text document or any nested
 *  JSON value. Inline blog/gallery images live in Tiptap JSON as
 *  image node src attributes, so saving a post must mark those
 *  uploads attached too, not only the cover. */
export function collectUrlsFromContent(content: unknown): string[] {
  const out = new Set<string>();
  const walk = (value: unknown, depth: number): void => {
    if (depth > 30 || value === null || value === undefined) return;
    if (typeof value === "string") {
      for (const match of value.match(URL_RE) ?? []) {
        // Trim sentence punctuation glued to a pasted link.
        out.add(match.replace(/[),.;]+$/, ""));
      }
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) walk(item, depth + 1);
      return;
    }
    if (typeof value === "object") {
      for (const item of Object.values(value)) walk(item, depth + 1);
    }
  };
  walk(content, 0);
  return [...out];
}

/** True when a stored JSON/text value mentions this file by URL
 *  or storage key. The cleanup safety double-check uses this on
 *  blog content, gallery descriptions and site setting values
 *  before any pending file is deleted. */
export function contentReferencesFile(
  content: unknown,
  url: string,
  key: string,
): boolean {
  if (content === null || content === undefined) return false;
  const text =
    typeof content === "string" ? content : JSON.stringify(content);
  if (!text) return false;
  return (url !== "" && text.includes(url)) || (key !== "" && text.includes(key));
}
