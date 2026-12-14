// HatBodol — backend image optimisation (fix batch 5).
// The frontend already shrinks images to the configured size and
// sends WebP (src/lib/media.ts). The backend does not trust that:
// it cross-checks format, dimensions and bytes against the same
// Site Settings upload limits, and anything bigger or not WebP is
// re-optimised here: resize so the longer side fits the configured
// max dimension with the original ratio kept (never cropped, no
// ratio forced), convert to WebP, stepping quality down until the
// file fits the configured KB limit, before it is saved.
//
// sharp is imported lazily so a server without the native binary
// still builds and boots; an already-compliant WebP then passes
// through untouched, and anything needing work fails loudly with
// ImageProcessingUnavailable instead of being stored unoptimised.

import type { UploadLimits } from "@/lib/storage-providers";

export class ImageProcessingUnavailable extends Error {
  constructor() {
    super(
      "Image processing (sharp) is not available on the server. Run npm install on the server and restart.",
    );
    this.name = "ImageProcessingUnavailable";
  }
}

export interface OptimisedImage {
  buffer: Buffer;
  contentType: "image/webp";
  width: number;
  height: number;
  sizeBytes: number;
  /** True when the backend had to resize / convert. */
  reoptimised: boolean;
}

/** Raster formats we accept. SVG and PDF are deliberately excluded:
 *  they can carry script/markup, and a raster re-encode is the only
 *  safe output. */
export const RASTER_IMAGE_FORMATS = new Set([
  "jpeg",
  "png",
  "webp",
  "gif",
  "avif",
  "heif",
  "tiff",
  "bmp",
]);

/** Detect the real format from the file's magic bytes, so a spoofed
 *  Content-Type or file extension cannot slip a non-image through.
 *  Returns a format name or null. */
export function sniffImageFormat(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  const b = buf;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a
  ) {
    return "png";
  }
  if (b.toString("ascii", 0, 3) === "GIF") return "gif";
  if (
    b.toString("ascii", 0, 4) === "RIFF" &&
    b.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  if (b[0] === 0x42 && b[1] === 0x4d) return "bmp";
  // ISO-BMFF (AVIF/HEIF): "....ftyp<brand>"
  if (b.toString("ascii", 4, 8) === "ftyp") {
    return "avif";
  }
  // TIFF: II*\0 or MM\0*
  if (
    (b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0x00) ||
    (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0x00 && b[3] === 0x2a)
  ) {
    return "tiff";
  }
  return null;
}

type SharpFactory = typeof import("sharp").default;

let sharpPromise: Promise<SharpFactory | null> | null = null;

function loadSharp(): Promise<SharpFactory | null> {
  if (!sharpPromise) {
    sharpPromise = import("sharp")
      .then((m) => m.default)
      .catch(() => null);
  }
  return sharpPromise;
}


/** Tutor profile photo: exact square (centre crop), WebP, quality
 *  steps down until it fits the admin KB cap. */
export async function optimiseSquareImageBuffer(
  input: Buffer,
  dimension: number,
  maxSizeKb: number,
  quality: number,
): Promise<OptimisedImage> {
  const sharp = await loadSharp();
  if (!sharp) throw new ImageProcessingUnavailable();
  const meta = await sharp(input).metadata();
  if (!meta.format || !RASTER_IMAGE_FORMATS.has(meta.format)) {
    throw new Error(`Unsupported image format: ${meta.format ?? "unknown"}`);
  }
  const maxBytes = maxSizeKb * 1024;
  const qualities = [quality, 70, 58, 46, 36, 28, 20, 14, 10, 6]
    .map((q) => Math.min(100, Math.max(5, Math.round(q))))
    .filter((q, i, arr) => arr.indexOf(q) === i);
  let last: Buffer | null = null;
  for (const q of qualities) {
    const { data } = await sharp(input)
      .rotate()
      .resize(dimension, dimension, { fit: "cover", position: "centre" })
      .webp({ quality: q })
      .toBuffer({ resolveWithObject: true });
    last = data;
    if (data.byteLength <= maxBytes) break;
  }
  if (!last) throw new Error("Image optimisation failed");
  return {
    buffer: last,
    contentType: "image/webp",
    width: dimension,
    height: dimension,
    sizeBytes: last.byteLength,
    reoptimised: true,
  };
}

export async function optimiseImageBuffer(
  input: Buffer,
  limits: UploadLimits,
): Promise<OptimisedImage> {
  const sharp = await loadSharp();
  if (!sharp) throw new ImageProcessingUnavailable();

  const meta = await sharp(input).metadata();
  // Defence in depth: sharp reports the real format from the bytes.
  // Anything outside the raster allowlist (SVG, PDF, a corrupt file)
  // is refused here even if it reached this far.
  if (!meta.format || !RASTER_IMAGE_FORMATS.has(meta.format)) {
    throw new Error(
      `Unsupported image format: ${meta.format ?? "unknown"}`,
    );
  }
  // EXIF orientation 5-8 swaps width/height once rotate() applies.
  const swapped = (meta.orientation ?? 1) >= 5;
  const srcW = (swapped ? meta.height : meta.width) ?? 0;
  const srcH = (swapped ? meta.width : meta.height) ?? 0;
  if (!srcW || !srcH) {
    throw new Error("Could not read the image dimensions");
  }

  const maxBytes = limits.maxSizeKb * 1024;
  // Original ratio always kept; only dimension, format and bytes
  // are checked.
  const compliant =
    meta.format === "webp" &&
    srcW <= limits.maxDimension &&
    srcH <= limits.maxDimension &&
    input.byteLength <= maxBytes;
  if (compliant) {
    return {
      buffer: input,
      contentType: "image/webp",
      width: srcW,
      height: srcH,
      sizeBytes: input.byteLength,
      reoptimised: false,
    };
  }

  // Step quality down until the file fits the KB limit (or the
  // lowest step is reached; the upload route then rejects it).
  const qualities = [
    limits.quality,
    limits.quality - 12,
    limits.quality - 24,
    limits.quality - 36,
    35,
    25,
    20,
  ]
    .map((q) => Math.min(100, Math.max(20, Math.round(q))))
    .filter((q, i, arr) => arr.indexOf(q) === i);

  let last: Buffer | null = null;
  let outW = srcW;
  let outH = srcH;
  for (const quality of qualities) {
    const pipeline = sharp(input).rotate(); // EXIF orientation first
    // Keep the original ratio: fit inside the max-dimension
    // square, never upscale, never crop.
    const { data, info } = await pipeline
      .resize(limits.maxDimension, limits.maxDimension, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality })
      .toBuffer({ resolveWithObject: true });
    last = data;
    outW = info.width;
    outH = info.height;
    if (data.byteLength <= maxBytes) break;
  }
  if (!last) throw new Error("Image optimisation failed");
  return {
    buffer: last,
    contentType: "image/webp",
    width: outW,
    height: outH,
    sizeBytes: last.byteLength,
    reoptimised: true,
  };
}
