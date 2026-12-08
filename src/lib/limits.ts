// HatBodol — weekly / per-user limits.
// Limits live in LimitConfig (Admin > Limits), with a New User column
// and a Trusted User column. A user is trusted after 2 confirmed
// deals (promotion rule, editable in LimitConfig). Per-user overrides
// in User.limitOverride win over both columns.

import db from "@/lib/db";

export const TRUSTED_DEALS = 2;

export async function getLimit(key: string): Promise<{
  newUserValue: number;
  trustedUserValue: number;
} | null> {
  const row = await db.limitConfig.findUnique({ where: { key } });
  if (!row) return null;
  const r = row as { newUserValue: number; trustedUserValue: number };
  return { newUserValue: r.newUserValue, trustedUserValue: r.trustedUserValue };
}

export async function getUserLimit(
  userId: string,
  key: string,
): Promise<number | null> {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  const u = user as {
    confirmedDeals: number;
    limitOverride: Record<string, number> | null;
  };
  if (u.limitOverride && typeof u.limitOverride[key] === "number") {
    return u.limitOverride[key];
  }
  const limit = await getLimit(key);
  if (!limit) return null;
  return u.confirmedDeals >= TRUSTED_DEALS
    ? limit.trustedUserValue
    : limit.newUserValue;
}

/** How many posts this user has left this week, e.g. "৩/৫ post বাকি". */
export async function getWeeklyPostsLeft(userId: string): Promise<{
  used: number;
  limit: number;
  left: number;
}> {
  const limit = (await getUserLimit(userId, "weekly_posts")) ?? 5;
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const used = await db.listing.count({
    where: { sellerId: userId, createdAt: { gte: weekAgo } },
  });
  return { used, limit, left: Math.max(0, limit - used) };
}

export async function getActiveProposalsCount(buyerId: string): Promise<number> {
  return db.proposal.count({
    where: { buyerId, status: { in: ["PENDING", "ACCEPTED", "RESERVED"] } },
  });
}
