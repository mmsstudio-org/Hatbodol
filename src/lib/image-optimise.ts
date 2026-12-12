// HatBodol — backend image optimisation (fix batch 5).
// The frontend already shrinks images to the configured size/ratio
// and sends WebP (src/lib/media.ts). The backend does not trust
// that: it cross-checks format, dimensions, ratio and bytes
// against the same Site Settings upload limits, and anything
// bigger, off-ratio or not WebP is re-optimised here — centre-crop
// to the configured ratio, resize so the longer side fits the
// configured max dimension, convert to WebP, stepping quality
// down until the file fits the configured KB limit — before it
// is saved to storage.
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
  /** True when the backend had to resize / crop / convert. */
  reoptimised: boolean;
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

/** The largest box with the configured ratio whose longer side
 *  equals the configured max dimension (ratio 4:3 + dimension
 *  1000 gives 1000x750; a portrait ratio gives 750x1000). */
function targetBox(limits: UploadLimits): { w: number; h: number } {
  const d = limits.maxDimension;
  if (limits.ratio >= 1) {
    return { w: d, h: Math.max(1, Math.round(d / limits.ratio)) };
  }
  return { w: Math.max(1, Math.round(d * limits.ratio)), h: d };
}

function ratioMatches(w: number, h: number, ratio: number): boolean {
  if (!w || !h) return false;
  return Math.abs(w / h - ratio) / ratio <= 0.01;
}

export async function optimiseImageBuffer(
  input: Buffer,
  limits: UploadLimits,
  opts?: { keepRatio?: boolean },
): Promise<OptimisedImage> {
  const sharp = await loadSharp();
  if (!sharp) throw new ImageProcessingUnavailable();

  const meta = await sharp(input).metadata();
  // EXIF orientation 5-8 swaps width/height once rotate() applies.
  const swapped = (meta.orientation ?? 1) >= 5;
  const srcW = (swapped ? meta.height : meta.width) ?? 0;
  const srcH = (swapped ? meta.width : meta.height) ?? 0;
  if (!srcW || !srcH) {
    throw new Error("Could not read the image dimensions");
  }

  const maxBytes = limits.maxSizeKb * 1024;
  // Hall of Fame photos keep their original ratio (no forced
  // centre-crop); only dimension, format and bytes are checked.
  const compliant =
    meta.format === "webp" &&
    srcW <= limits.maxDimension &&
    srcH <= limits.maxDimension &&
    (opts?.keepRatio === true || ratioMatches(srcW, srcH, limits.ratio)) &&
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

  const box = targetBox(limits);
  // Centre-crop to the configured ratio at source resolution
  // first (sharp's fit:"cover" + withoutEnlargement skips the crop
  // when the source is smaller than the box, leaving the ratio
  // wrong), then resize down into the box, never up.
  let cropW = Math.min(srcW, Math.round(srcH * limits.ratio));
  let cropH = Math.round(cropW / limits.ratio);
  if (cropH > srcH) {
    cropH = srcH;
    cropW = Math.round(cropH * limits.ratio);
  }
  const outTargetW = Math.min(cropW, box.w);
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
  let outW = box.w;
  let outH = box.h;
  for (const quality of qualities) {
    const pipeline = sharp(input).rotate(); // EXIF orientation first
    const { data, info } = opts?.keepRatio
      ? // Keep the original ratio: fit inside the max-dimension
        // square, never upscale, no crop.
        await pipeline
          .resize(limits.maxDimension, limits.maxDimension, {
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality })
          .toBuffer({ resolveWithObject: true })
      : await pipeline
          .extract({
            left: Math.max(0, Math.round((srcW - cropW) / 2)),
            top: Math.max(0, Math.round((srcH - cropH) / 2)),
            width: cropW,
            height: cropH,
          })
          .resize(outTargetW, Math.round(outTargetW / limits.ratio), {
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
