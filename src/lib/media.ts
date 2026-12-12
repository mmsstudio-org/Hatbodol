// HatBodol — media helpers.
// Three separate paths, deliberately kept apart:
//   1. Uploaded images: the FRONTEND optimises them before upload
//      to the Site Settings upload limits (fixed size/ratio, WebP).
//      See optimiseImageFile(). The backend cross-checks and
//      re-optimises anything bigger or off-ratio
//      (src/lib/image-optimise.ts), so the stored file always
//      matches the configured size/ratio in WebP.
//   2. Google Drive links: no optimisation, shown as-is. We only turn
//      a shareable link into a publicly accessible direct URL.
//   3. YouTube: optional embed for a listing, ID extracted from any
//      normal YouTube URL.

export interface ClientUploadLimits {
  maxWidth: number;
  maxHeight: number;
  maxBytes: number;
  maxPhotos: number;
  ratio: number;
  quality: number;
}

/** Fallback limits, used until the settings fetch lands (and if it
 *  fails). The live values come from Site Settings > Storage via
 *  GET /api/uploads/limits. */
export const UPLOAD_LIMITS: ClientUploadLimits = {
  maxWidth: 1600,
  maxHeight: 1600,
  maxBytes: 2 * 1024 * 1024,
  maxPhotos: 4,
  // 4:3 cover, as in the listing card.
  ratio: 4 / 3,
  quality: 82,
};

let limitsPromise: Promise<ClientUploadLimits> | null = null;

/** The configured upload limits, fetched once per page load. */
export function fetchUploadLimits(): Promise<ClientUploadLimits> {
  if (!limitsPromise) {
    limitsPromise = fetch("/api/uploads/limits")
      .then((res) => {
        if (!res.ok) throw new Error("limits failed");
        return res.json() as Promise<Partial<ClientUploadLimits>>;
      })
      .then((d) => ({
        maxWidth: d.maxWidth ?? UPLOAD_LIMITS.maxWidth,
        maxHeight: d.maxHeight ?? UPLOAD_LIMITS.maxHeight,
        maxBytes: d.maxBytes ?? UPLOAD_LIMITS.maxBytes,
        maxPhotos: d.maxPhotos ?? UPLOAD_LIMITS.maxPhotos,
        ratio: d.ratio ?? UPLOAD_LIMITS.ratio,
        quality: d.quality ?? UPLOAD_LIMITS.quality,
      }))
      .catch(() => UPLOAD_LIMITS);
  }
  return limitsPromise;
}

/** Client-side only: shrink an image file to the configured fixed
 *  size/ratio (centre-crop, never upscale) and encode it as WebP.
 *  Falls back to JPEG only when the browser cannot encode WebP.
 *  Throws if the file is not an image. Never runs on the server;
 *  Drive links never go through this. */
export async function optimiseImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Not an image file");
  }
  const limits = await fetchUploadLimits();
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    limits.maxWidth / bitmap.width,
    limits.maxHeight / bitmap.height,
  );
  const targetW = Math.round(bitmap.width * scale);
  const targetH = Math.round(bitmap.height * scale);
  // Centre-crop to the configured ratio.
  const cropW = Math.min(targetW, Math.round(targetH * limits.ratio));
  const cropH = Math.round(cropW / limits.ratio);
  const sx = Math.round((targetW - cropW) / 2);
  const sy = Math.round((targetH - cropH) / 2);
  const canvas = document.createElement("canvas");
  canvas.width = cropW;
  canvas.height = cropH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bitmap, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
  bitmap.close();

  const baseName = file.name.replace(/\.[^.]+$/, "");
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, quality),
    );

  // WebP first, at the configured quality, stepping down until the
  // file fits the byte limit.
  const startQ = Math.min(1, Math.max(0.1, limits.quality / 100));
  for (const quality of [startQ, startQ - 0.15, startQ - 0.3, 0.4]) {
    if (quality <= 0) continue;
    const blob = await encode("image/webp", quality);
    if (blob && blob.type === "image/webp" && blob.size <= limits.maxBytes) {
      return new File([blob], `${baseName}.webp`, { type: "image/webp" });
    }
    // Browser cannot encode WebP (blob came back as PNG): stop
    // trying WebP and use the JPEG path below.
    if (blob && blob.type !== "image/webp") break;
  }
  // JPEG fallback (no WebP encoder, or WebP never fit the limit).
  for (const quality of [0.85, 0.7, 0.55, 0.5]) {
    const blob = await encode("image/jpeg", quality);
    if (blob && blob.size <= limits.maxBytes) {
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
    }
  }
  // Last resort: smallest WebP we can make; the backend
  // re-optimises and enforces the byte limit again.
  const blob = await encode("image/webp", 0.4);
  if (blob && blob.type === "image/webp") {
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  }
  throw new Error("Image optimisation failed");
}

/** Turn a Google Drive shareable link into a publicly accessible URL.
 *  Accepts /file/d/<id>/view, open?id=<id>, uc?id=<id>, and plain IDs.
 *  Returns null when no file ID can be found. The image is shown
 *  as-is from Drive; nothing is downloaded or optimised here. */
export function driveDirectUrl(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  const byPath = s.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
  const byQuery = s.match(/[?&]id=([A-Za-z0-9_-]+)/);
  const plain = /^[A-Za-z0-9_-]{20,}$/.test(s) ? s : null;
  const id = byPath?.[1] ?? byQuery?.[1] ?? plain;
  if (!id) return null;
  return `https://drive.google.com/thumbnail?id=${id}&sz=w1600`;
}

/** Extract a YouTube video ID from watch / youtu.be / shorts / embed URLs. */
export function youtubeVideoId(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?.*v=)([A-Za-z0-9_-]{11})/,
    /(?:youtu\.be\/)([A-Za-z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = s.match(p);
    if (m) return m[1];
  }
  return /^[A-Za-z0-9_-]{11}$/.test(s) ? s : null;
}

export function youtubeEmbedUrl(input: string): string | null {
  const id = youtubeVideoId(input);
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}
