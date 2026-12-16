// HatBodol — rich text shared rules (editor + public renderer).
// Pure helpers so the editor, the public BlogContent renderer and
// the smoke test all agree on what is safe to store and show.

/** Only #rgb or #rrggbb hex colours are ever stored or rendered.
 *  Anything else (named colours, rgb(), url(), expressions) is
 *  rejected, so a crafted document cannot inject CSS. Returns the
 *  normalised lowercase #rrggbb form, or null. */
export function sanitizeHexColor(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim().toLowerCase();
  const short = /^#([0-9a-f]{3})$/.exec(value);
  if (short) {
    const [r, g, b] = short[1].split("");
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return /^#[0-9a-f]{6}$/.test(value) ? value : null;
}

export const IMAGE_WIDTH_PRESETS = [25, 50, 75, 100] as const;
export type ImageAlign = "left" | "center" | "right" | "float-left" | "float-right";

export function sanitizeImageWidthPercent(raw: unknown): number | null {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  return rounded >= 10 && rounded <= 100 ? rounded : null;
}

export function sanitizeImageAlign(raw: unknown): ImageAlign | null {
  return raw === "left" || raw === "center" || raw === "right" || raw === "float-left" || raw === "float-right"
    ? raw
    : null;
}

/** Inline style for an editor image, identical in the editor and
 *  on the public page. Width is a percent of the article column;
 *  alignment uses auto margins on a block image. The box is a
 *  16:9 frame (aspect-ratio) and the image itself is
 *  object-contain on the theme surface, so inline images are
 *  never cropped while the editor width/align controls keep
 *  working exactly as before. */
export function imageStyle(
  widthPercent: unknown,
  align: unknown,
): Record<string, string> {
  const width = sanitizeImageWidthPercent(widthPercent);
  const a = sanitizeImageAlign(align);
  const style: Record<string, string> = {
    display: "block",
    maxWidth: "100%",
    height: "auto",
    aspectRatio: "16 / 9",
    objectFit: "contain",
    background: "var(--surface-2)",
  };
  if (width !== null) style.width = `${width}%`;
  if (a === "center") {
    style.marginLeft = "auto";
    style.marginRight = "auto";
  } else if (a === "right") {
    style.marginLeft = "auto";
    style.marginRight = "0";
  } else if (a === "left") {
    style.marginLeft = "0";
    style.marginRight = "auto";
  } else if (a === "float-left") {
    style.float = "left";
    style.margin = "0.25rem 1rem 0.75rem 0";
  } else if (a === "float-right") {
    style.float = "right";
    style.margin = "0.25rem 0 0.75rem 1rem";
  }
  return style;
}

/** The same style as a CSS string, for Tiptap renderHTML. */
export function imageStyleText(
  widthPercent: unknown,
  align: unknown,
): string {
  return Object.entries(imageStyle(widthPercent, align))
    .map(
      ([key, value]) =>
        `${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${value}`,
    )
    .join("; ");
}

/** Only a bare 11-char YouTube video id is stored; embed URL is
 *  always rebuilt on youtube-nocookie, never taken from input. */
export function sanitizeYoutubeId(raw: unknown): string | null {
  return typeof raw === "string" && /^[A-Za-z0-9_-]{11}$/.test(raw)
    ? raw
    : null;
}
export function youtubeEmbedUrl(raw: unknown): string | null {
  const id = sanitizeYoutubeId(raw);
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

export function mediaWrapperStyle(widthPercent: unknown, align: unknown): Record<string,string> {
  const s = imageStyle(widthPercent, align);
  delete s.objectFit; delete s.background;
  if (!s.width) s.width = "100%";
  if (!s.margin && !s.marginLeft) s.margin = "1rem 0";
  return s;
}
export function mediaFloatClass(align: unknown): string {
  const a = sanitizeImageAlign(align);
  return a === "float-left" || a === "float-right" ? "media-float" : "";
}
