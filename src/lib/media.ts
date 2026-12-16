// HatBodol — media helpers.
// Three separate paths, deliberately kept apart:
//   1. Uploaded images: the FRONTEND optimises them before upload
//      to the Site Settings upload limits (max dimension + KB cap,
//      WebP). The image is never cropped and its ratio is never
//      forced; only downscaled. See optimiseImageFile(). The
//      backend cross-checks and re-optimises anything bigger
//      (src/lib/image-optimise.ts) the same way.
//   2. Google Drive links: a shareable link becomes a public
//      thumbnail URL, rendered through Next Image optimisation
//      (see OptimizedImage). Admin can switch this option off.
//   3. YouTube: optional embed for a listing, ID extracted from any
//      normal YouTube URL.

export interface ClientUploadLimits {
  /** Longer side (width or height) may not exceed this, in px. */
  maxDimension: number;
  /** Stored file size cap, in kilobytes. */
  maxSizeKb: number;
  maxPhotos: number;
  quality: number;
  driveEnabled: boolean;
  tutorPhotoDimension: number;
  tutorPhotoMaxSizeKb: number;
  blogMaxDimension: number;
  blogMaxSizeKb: number;
}

/** Fallback limits, used until the settings fetch lands (and if it
 *  fails). The live values come from Site Settings > Storage via
 *  GET /api/uploads/limits. */
export const UPLOAD_LIMITS: ClientUploadLimits = {
  maxDimension: 1000,
  maxSizeKb: 200,
  maxPhotos: 4,
  quality: 82,
  driveEnabled: true,
  tutorPhotoDimension: 300,
  tutorPhotoMaxSizeKb: 15,
  blogMaxDimension: 2048,
  blogMaxSizeKb: 200,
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
        maxDimension: d.maxDimension ?? UPLOAD_LIMITS.maxDimension,
        maxSizeKb: d.maxSizeKb ?? UPLOAD_LIMITS.maxSizeKb,
        maxPhotos: d.maxPhotos ?? UPLOAD_LIMITS.maxPhotos,
        quality: d.quality ?? UPLOAD_LIMITS.quality,
        driveEnabled: d.driveEnabled ?? UPLOAD_LIMITS.driveEnabled,
        tutorPhotoDimension: d.tutorPhotoDimension ?? UPLOAD_LIMITS.tutorPhotoDimension,
        tutorPhotoMaxSizeKb: d.tutorPhotoMaxSizeKb ?? UPLOAD_LIMITS.tutorPhotoMaxSizeKb,
        blogMaxDimension: d.blogMaxDimension ?? UPLOAD_LIMITS.blogMaxDimension,
        blogMaxSizeKb: d.blogMaxSizeKb ?? UPLOAD_LIMITS.blogMaxSizeKb,
      }))
      .catch(() => UPLOAD_LIMITS);
  }
  return limitsPromise;
}

/** Client-side only: shrink an image file to the configured limits
 *  and encode it as WebP. The image goes up exactly as given: never
 *  cropped, ratio never forced. Only the longer side is downscaled
 *  to the max dimension (never upscale) and quality steps down
 *  until the file fits the KB limit. Falls back to JPEG only when
 *  the browser cannot encode WebP. Throws if the file is not an
 *  image. Never runs on the server; Drive links never go through
 *  this. */
export async function optimiseImageFile(
  file: File,
  profile: "default" | "blog" = "default",
): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Not an image file");
  }
  const limits = await fetchUploadLimits();
  const maxBytes =
    (profile === "blog" ? limits.blogMaxSizeKb : limits.maxSizeKb) * 1024;
  const maxDimension =
    profile === "blog" ? limits.blogMaxDimension : limits.maxDimension;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    maxDimension / Math.max(bitmap.width, bitmap.height),
  );
  const outW = Math.max(1, Math.round(bitmap.width * scale));
  const outH = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bitmap, 0, 0, outW, outH);
  bitmap.close();

  const baseName = file.name.replace(/\.[^.]+$/, "");
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, quality),
    );

  // WebP first, at the configured quality, stepping down until the
  // file fits the KB limit (or the lowest step is reached).
  const startQ = Math.min(1, Math.max(0.1, limits.quality / 100));
  const webpSteps = [
    startQ,
    startQ - 0.12,
    startQ - 0.24,
    startQ - 0.36,
    0.35,
    0.25,
    0.2,
  ].filter((q, i, arr) => q > 0.05 && arr.indexOf(q) === i);
  for (const quality of webpSteps) {
    const blob = await encode("image/webp", quality);
    if (blob && blob.type === "image/webp" && blob.size <= maxBytes) {
      return new File([blob], `${baseName}.webp`, { type: "image/webp" });
    }
    // Browser cannot encode WebP (blob came back as PNG): stop
    // trying WebP and use the JPEG path below.
    if (blob && blob.type !== "image/webp") break;
  }
  // JPEG fallback (no WebP encoder, or WebP never fit the limit).
  for (const quality of [0.85, 0.7, 0.55, 0.4, 0.3]) {
    const blob = await encode("image/jpeg", quality);
    if (blob && blob.size <= maxBytes) {
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
    }
  }
  // Last resort: smallest WebP we can make; the backend
  // re-optimises and enforces the KB limit again.
  const blob = await encode("image/webp", 0.2);
  if (blob && blob.type === "image/webp") {
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  }
  throw new Error("Image optimisation failed");
}


/** Tutor profile photo: upload only, fixed square. Centre-crops to
 *  a square and encodes at exactly the admin dimension, quality
 *  stepping down until it fits the admin KB cap. */
export async function optimiseTutorPhotoFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error("Not an image file");
  const limits = await fetchUploadLimits();
  const dim = limits.tutorPhotoDimension;
  const maxBytes = limits.tutorPhotoMaxSizeKb * 1024;
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = Math.round((bitmap.width - side) / 2);
  const sy = Math.round((bitmap.height - side) / 2);
  const canvas = document.createElement("canvas");
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, dim, dim);
  bitmap.close();
  const baseName = file.name.replace(/\.[^.]+$/, "");
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  for (const type of ["image/webp", "image/jpeg"]) {
    for (const quality of [0.82, 0.7, 0.58, 0.46, 0.36, 0.28, 0.2, 0.14, 0.1]) {
      const blob = await encode(type, quality);
      if (!blob) continue;
      if (type === "image/webp" && blob.type !== "image/webp") break;
      if (blob.size <= maxBytes) {
        const ext = type === "image/webp" ? "webp" : "jpg";
        return new File([blob], `${baseName}.${ext}`, { type });
      }
    }
  }
  throw new Error(
    `Photo is too large even after optimisation (max ${limits.tutorPhotoMaxSizeKb} KB)`,
  );
}

/** Turn a Google Drive shareable link into a publicly accessible URL.
 *  Accepts /file/d/<id>/view, open?id=<id>, uc?id=<id>, and plain IDs.
 *  Returns null when no file ID can be found. Rendering goes
 *  through Next Image optimisation for the Drive host. */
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
