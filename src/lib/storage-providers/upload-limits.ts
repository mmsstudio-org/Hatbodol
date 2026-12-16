// HatBodol — upload size/dimension limits from Site Settings.

import { getSetting } from "../site-settings";

// ---------------------------------------------------------------------------
// Upload limits (Site Settings > Storage). The frontend shrinks to
// these before upload; the backend cross-checks and re-optimises to
// the same numbers, so both sides read one source of truth.
//
// One max dimension in pixels caps the LONGER side (width or
// height, whichever is bigger, neither may exceed it). Images are
// never cropped and no ratio is forced; the original ratio is
// always kept. Max size is in kilobytes; quality steps down until
// the WebP fits. Defaults: 1000 px, 200 KB.
// ---------------------------------------------------------------------------

export interface UploadLimits {
  /** Longer side (width or height) may not exceed this, in px. */
  maxDimension: number;
  /** Stored file size cap, in kilobytes. */
  maxSizeKb: number;
  maxPhotos: number;
  /** WebP quality 1-100. */
  quality: number;
  /** Google Drive image option in the post flow. */
  driveEnabled: boolean;
  /** Tutor photo exact square side, px. */
  tutorPhotoDimension: number;
  tutorPhotoMaxSizeKb: number;
  blogMaxDimension: number;
  blogMaxSizeKb: number;
}

export const DEFAULT_UPLOAD_LIMITS: UploadLimits = {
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

/** Allowed ranges for the two numeric limits (settings UI + API). */
export const UPLOAD_DIMENSION_RANGE = { min: 200, max: 4000 } as const;
export const UPLOAD_SIZE_KB_RANGE = { min: 20, max: 5000 } as const;
export const TUTOR_PHOTO_DIMENSION_RANGE = { min: 100, max: 1000 } as const;
export const BLOG_UPLOAD_DIMENSION_RANGE = { min: 200, max: 6000 } as const;
export const BLOG_UPLOAD_SIZE_KB_RANGE = { min: 20, max: 5000 } as const;
export const TUTOR_PHOTO_SIZE_KB_RANGE = { min: 5, max: 200 } as const;

function positiveInt(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
}

/** A stored numeric setting, or null when unset / cleared / invalid. */
function storedInt(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

function clamp(v: number, range: { min: number; max: number }): number {
  return Math.min(Math.max(v, range.min), range.max);
}

export async function getUploadLimits(): Promise<UploadLimits> {
  const [dim, sizeKb, photos, quality, driveEnabled, tutorDim, tutorSizeKb, blogDim, blogSizeKb] = await Promise.all([
    getSetting<unknown>("TECHNICAL", "upload_max_dimension", null),
    getSetting<unknown>("TECHNICAL", "upload_max_size_kb", null),
    getSetting<unknown>("TECHNICAL", "upload_max_photos", 4),
    getSetting<unknown>("TECHNICAL", "upload_quality", 82),
    getSetting<unknown>("TECHNICAL", "upload_drive_enabled", true),
    getSetting<unknown>("TECHNICAL", "tutor_photo_dimension", null),
    getSetting<unknown>("TECHNICAL", "tutor_photo_max_size_kb", null),
    getSetting<unknown>("TECHNICAL", "blog_upload_max_dimension", null),
    getSetting<unknown>("TECHNICAL", "blog_upload_max_size_kb", null),
  ]);

  const maxDimension = clamp(
    storedInt(dim) ?? DEFAULT_UPLOAD_LIMITS.maxDimension,
    UPLOAD_DIMENSION_RANGE,
  );
  const maxSizeKb = clamp(
    storedInt(sizeKb) ?? DEFAULT_UPLOAD_LIMITS.maxSizeKb,
    UPLOAD_SIZE_KB_RANGE,
  );

  const q = Number(quality);
  return {
    maxDimension,
    maxSizeKb,
    maxPhotos: Math.min(positiveInt(photos, 4), 20),
    quality:
      Number.isFinite(q) && q >= 1 && q <= 100
        ? Math.round(q)
        : DEFAULT_UPLOAD_LIMITS.quality,
    driveEnabled:
      driveEnabled === false || driveEnabled === "false" ? false : true,
    tutorPhotoDimension: clamp(
      storedInt(tutorDim) ?? DEFAULT_UPLOAD_LIMITS.tutorPhotoDimension,
      TUTOR_PHOTO_DIMENSION_RANGE,
    ),
    tutorPhotoMaxSizeKb: clamp(
      storedInt(tutorSizeKb) ?? DEFAULT_UPLOAD_LIMITS.tutorPhotoMaxSizeKb,
      TUTOR_PHOTO_SIZE_KB_RANGE,
    ),
    blogMaxDimension: clamp(
      storedInt(blogDim) ?? DEFAULT_UPLOAD_LIMITS.blogMaxDimension,
      BLOG_UPLOAD_DIMENSION_RANGE,
    ),
    blogMaxSizeKb: clamp(
      storedInt(blogSizeKb) ?? DEFAULT_UPLOAD_LIMITS.blogMaxSizeKb,
      BLOG_UPLOAD_SIZE_KB_RANGE,
    ),
  };
}
