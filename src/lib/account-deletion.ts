// HatBadal — soft account deletion. Requesting deletion stamps
// User.deletionRequestedAt and hides ACTIVE listings; logging in
// during the grace period offers restore. The cleanup cron purges
// accounts past the admin-set grace days with the full cascade.

import db from "@/lib/db";
import { getSetting } from "@/lib/site-settings";

export const DEFAULT_ACCOUNT_DELETION_GRACE_DAYS = 7;

export function clampGraceDays(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_ACCOUNT_DELETION_GRACE_DAYS;
  return Math.min(90, Math.max(0, Math.round(n)));
}

export async function getAccountDeletionGraceDays(): Promise<number> {
  return clampGraceDays(
    await getSetting<unknown>(
      "TECHNICAL",
      "account_deletion_grace_days",
      DEFAULT_ACCOUNT_DELETION_GRACE_DAYS,
    ),
  );
}

export function deletionDueAt(requestedAt: Date, graceDays: number): Date {
  return new Date(requestedAt.getTime() + graceDays * 24 * 60 * 60 * 1000);
}

/** Mark deletion pending and hide ACTIVE listings (restorable). */
export async function requestAccountDeletion(userId: string): Promise<Date> {
  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { deletionRequestedAt: now },
    });
    await tx.listing.updateMany({
      where: { sellerId: userId, status: "ACTIVE" },
      data: { status: "HIDDEN", hiddenByAccountDeletion: true },
    });
  });
  return now;
}

/** Cancel a pending deletion and unhide listings hidden by it. */
export async function restoreAccount(userId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { deletionRequestedAt: null },
    });
    await tx.listing.updateMany({
      where: { sellerId: userId, hiddenByAccountDeletion: true },
      data: { status: "ACTIVE", hiddenByAccountDeletion: false },
    });
  });
}

/** Permanent purge: the full cascade, one transaction. */
export async function purgeUserAccount(userId: string): Promise<void> {
  await db.$transaction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (tx: any) => {
      await tx.report.deleteMany({
        where: {
          OR: [
            { reporterId: userId },
            { targetUserId: userId },
            { resolvedById: userId },
            { listing: { sellerId: userId } },
          ],
        },
      });
      await tx.notification.deleteMany({
        where: {
          OR: [
            { listing: { sellerId: userId } },
            { proposal: { buyerId: userId } },
          ],
        },
      });
      await tx.proposal.deleteMany({ where: { buyerId: userId } });
      await tx.listing.deleteMany({ where: { sellerId: userId } });
      await tx.user.delete({ where: { id: userId } });
    },
  );
}

/** Cron step: purge accounts whose grace period has passed. */
export async function purgeDueAccounts(
  now: Date,
  graceDays: number,
  batch = 20,
): Promise<number> {
  const cutoff = new Date(now.getTime() - graceDays * 24 * 60 * 60 * 1000);
  const due = (await db.user.findMany({
    where: { deletionRequestedAt: { lt: cutoff } },
    select: { id: true },
    orderBy: { deletionRequestedAt: "asc" },
    take: batch,
  })) as { id: string }[];
  let purged = 0;
  for (const u of due) {
    await purgeUserAccount(u.id);
    purged += 1;
  }
  return purged;
}
