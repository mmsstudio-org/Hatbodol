// HatBodol — media helpers.
// Three separate paths, deliberately kept apart:
//   1. Uploaded images: the FRONTEND optimises them before upload
//      (max width/height in px, max bytes). See optimiseImageFile()
//      and the limits below, which Site Settings can override.
//   2. Google Drive links: no optimisation, shown as-is. We only turn
//      a shareable link into a publicly accessible direct URL.
//   3. YouTube: optional embed for a listing, ID extracted from any
//      normal YouTube URL.

export const UPLOAD_LIMITS = {
  maxWidth: Number(process.env.NEXT_PUBLIC_UPLOAD_MAX_WIDTH ?? 1600),
  maxHeight: Number(process.env.NEXT_PUBLIC_UPLOAD_MAX_HEIGHT ?? 1600),
  maxBytes: Number(process.env.NEXT_PUBLIC_UPLOAD_MAX_BYTES ?? 2 * 1024 * 1024),
  maxPhotos: Number(process.env.NEXT_PUBLIC_UPLOAD_MAX_PHOTOS ?? 4),
  // 4:3 cover, as in the listing card.
  ratio: 4 / 3,
} as const;

/** Client-side only: downscale + JPEG-compress an image file to the
 *  upload limits, keeping the 4:3 cover ratio by centre-cropping.
 *  Returns the optimised file. Throws if the file is not an image.
 *  Never runs on the server; Drive links never go through this. */
export async function optimiseImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Not an image file");
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    UPLOAD_LIMITS.maxWidth / bitmap.width,
    UPLOAD_LIMITS.maxHeight / bitmap.height,
  );
  const targetW = Math.round(bitmap.width * scale);
  const targetH = Math.round(bitmap.height * scale);
  // Centre-crop to 4:3.
  const cropW = Math.min(targetW, Math.round(targetH * UPLOAD_LIMITS.ratio));
  const cropH = Math.round(cropW / UPLOAD_LIMITS.ratio);
  const sx = Math.round((targetW - cropW) / 2);
  const sy = Math.round((targetH - cropH) / 2);
  const canvas = document.createElement("canvas");
  canvas.width = cropW;
  canvas.height = cropH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bitmap, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
  bitmap.close();
  // Try qualities until the file fits the byte limit.
  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && blob.size <= UPLOAD_LIMITS.maxBytes) {
      return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", {
        type: "image/jpeg",
      });
    }
  }
  // Last resort: return the smallest we made, the server still rejects
  // anything over the limit.
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.5),
  );
  if (!blob) throw new Error("Image optimisation failed");
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", {
    type: "image/jpeg",
  });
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
