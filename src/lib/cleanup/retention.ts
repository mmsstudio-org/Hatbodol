// HatBodol — cleanup retention settings and batch sizes.

import { getSetting } from "@/lib/site-settings";
import {
  DEFAULT_PUSH_TOKEN_STALE_DAYS,
  DEFAULT_SOLD_IMAGE_DAYS,
  clampRetentionDays,
} from "@/lib/cleanup-shared";
import { clampOrphanUploadHours } from "@/lib/stored-file-shared";

export const CLEANUP_TOKEN_BATCH = 200;
export const CLEANUP_LISTING_BATCH = 50;
export const CLEANUP_ORPHAN_BATCH = 100;

export async function getCleanupRetention() {
  const [tokenDays, soldDays, orphanHours] = await Promise.all([
    getSetting<unknown>(
      "TECHNICAL",
      "cleanup_push_token_stale_days",
      DEFAULT_PUSH_TOKEN_STALE_DAYS,
    ),
    getSetting<unknown>(
      "TECHNICAL",
      "cleanup_sold_image_days",
      DEFAULT_SOLD_IMAGE_DAYS,
    ),
    getSetting<unknown>("TECHNICAL", "cleanup_orphan_upload_hours", 24),
  ]);
  return {
    pushTokenStaleDays: clampRetentionDays(
      tokenDays,
      DEFAULT_PUSH_TOKEN_STALE_DAYS,
      7,
      365,
    ),
    soldImageDays: clampRetentionDays(
      soldDays,
      DEFAULT_SOLD_IMAGE_DAYS,
      1,
      365,
    ),
    orphanUploadHours: clampOrphanUploadHours(orphanHours),
  };
}
