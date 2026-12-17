// HatBadal — cleanup retention rules, pure helpers.
// Used by src/lib/cleanup.ts and the smoke test.

export const DEFAULT_PUSH_TOKEN_STALE_DAYS = 90;
export const DEFAULT_SOLD_IMAGE_DAYS = 30;
export const DEFAULT_NOTIFICATION_READ_DAYS = 90;
export const DEFAULT_REPORT_RESOLVED_DAYS = 90;

/** Resolved-report retention: 0 off, else clamp 7..365. */
export function clampReportResolvedDays(raw: unknown): number {
  const n = typeof raw === "string" ? Number(raw) : (raw as number);
  if (n === 0) return 0;
  return clampRetentionDays(n, DEFAULT_REPORT_RESOLVED_DAYS, 7, 365);
}

/** Personal-notification retention (setting key keeps its
 *  historical cleanup_notification_read_days name): 0 turns it
 *  off, otherwise the value clamps into 7..365 days so a typo
 *  cannot wipe recent history. Applies to read AND unread
 *  personal notifications alike. */
export function clampNotificationReadDays(raw: unknown): number {
  const n = typeof raw === "string" ? Number(raw) : (raw as number);
  if (n === 0) return 0;
  return clampRetentionDays(n, DEFAULT_NOTIFICATION_READ_DAYS, 7, 365);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Clamp a configured retention value into its allowed range,
 *  falling back to the default when unset or malformed. */
export function clampRetentionDays(
  raw: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  const n = typeof raw === "string" ? Number(raw) : (raw as number);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function staleCutoff(now: Date, days: number): Date {
  return new Date(now.getTime() - days * DAY_MS);
}

/** A personal notification is due for cleanup once it is older
 *  than the retention days, whether it was read or not. Read
 *  state is deliberately not an input. System notices are not
 *  personal notifications and never pass through here: expiry
 *  only hides them from users, history is kept. */
export function personalNotificationCleanupDue(
  createdAt: Date,
  now: Date,
  days: number,
): boolean {
  return days > 0 && createdAt.getTime() < staleCutoff(now, days).getTime();
}

export function isStaleToken(
  lastSeenAt: Date,
  now: Date,
  days: number,
): boolean {
  return lastSeenAt.getTime() < staleCutoff(now, days).getTime();
}

/**
 * When a sold listing's images become due for cleanup. SOLD uses
 * soldAt, stamped when the sale completed. ASSUMED_SOLD uses
 * assumedSoldAt, stamped by the expiry cron; rows from before that
 * field existed fall back to updatedAt. Anything else is never due.
 */
export function soldImageDue(
  listing: {
    status: string;
    soldAt: Date | null;
    assumedSoldAt: Date | null;
    updatedAt: Date;
  },
  now: Date,
  days: number,
): boolean {
  const cutoff = staleCutoff(now, days).getTime();
  if (listing.status === "SOLD") {
    return listing.soldAt !== null && listing.soldAt.getTime() < cutoff;
  }
  if (listing.status === "ASSUMED_SOLD") {
    const at = listing.assumedSoldAt ?? listing.updatedAt;
    return at.getTime() < cutoff;
  }
  return false;
}
