// HatBodol — cleanup retention settings and batch sizes.

import { getSetting } from "@/lib/site-settings";
import {
  DEFAULT_NOTIFICATION_READ_DAYS,
  DEFAULT_PUSH_TOKEN_STALE_DAYS,
  DEFAULT_REPORT_RESOLVED_DAYS,
  DEFAULT_SOLD_IMAGE_DAYS,
  clampNotificationReadDays,
  clampReportResolvedDays,
  clampRetentionDays,
} from "@/lib/cleanup-shared";
import { clampOrphanUploadHours } from "@/lib/stored-file-shared";

export const CLEANUP_TOKEN_BATCH = 200;
export const CLEANUP_LISTING_BATCH = 50;
export const CLEANUP_ORPHAN_BATCH = 100;
export const CLEANUP_NOTIFICATION_BATCH = 500;
export const CLEANUP_SESSION_BATCH = 500;
export const CLEANUP_REPORT_BATCH = 500;

export async function getCleanupRetention() {
  const [tokenDays, soldDays, orphanHours, notificationDays, reportDays] =
    await Promise.all([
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
    getSetting<unknown>(
      "TECHNICAL",
      "cleanup_notification_read_days",
      DEFAULT_NOTIFICATION_READ_DAYS,
    ),
    getSetting<unknown>(
      "TECHNICAL",
      "cleanup_report_resolved_days",
      DEFAULT_REPORT_RESOLVED_DAYS,
    ),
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
    notificationReadDays: clampNotificationReadDays(notificationDays),
    reportResolvedDays: clampReportResolvedDays(reportDays),
  };
}
