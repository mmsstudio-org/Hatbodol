// HatBadal — push token registration and topic subscription.

import db from "@/lib/db";
import { PUSH_TOPIC_ALL_USERS } from "@/lib/push-shared";
import { getMessaging } from "./config";

export async function subscribeTokensToTopic(tokens: string[]) {
  if (tokens.length === 0)
    return { successCount: 0, failureCount: 0, errors: [] as string[] };
  const messaging = await getMessaging();
  if (!messaging)
    return {
      successCount: 0,
      failureCount: tokens.length,
      errors: ["admin_not_configured"],
    };
  try {
    const res = await messaging.subscribeToTopic(
      tokens,
      PUSH_TOPIC_ALL_USERS,
    );
    const errors = (res.errors ?? []).map(
      (e: { error?: { code?: string } }) => e.error?.code ?? "unknown",
    );
    if (res.failureCount > 0) {
      console.error("FCM topic subscribe partial failure", errors);
    }
    return {
      successCount: res.successCount ?? 0,
      failureCount: res.failureCount ?? 0,
      errors,
    };
  } catch (e) {
    console.error("FCM topic subscribe failed", e);
    return {
      successCount: 0,
      failureCount: tokens.length,
      errors: [(e as { code?: string })?.code ?? "subscribe_failed"],
    };
  }
}

/** Unsubscribe tokens from the all_users topic. Best effort. */
export async function unsubscribeTokensFromTopic(tokens: string[]) {
  if (tokens.length === 0) return;
  const messaging = await getMessaging();
  if (!messaging) return;
  try {
    await messaging.unsubscribeFromTopic(tokens, PUSH_TOPIC_ALL_USERS);
  } catch (e) {
    console.error("FCM topic unsubscribe failed", e);
  }
}

/**
 * Register a browser token for a user. The token row is unique, so
 * the same browser signing in as a different user reassigns the
 * row to the new user. Also subscribes the token to all_users.
 * Refuses when the user's master push toggle is off.
 */
export async function registerPushToken(
  userId: string,
  token: string,
  meta: { userAgent?: string | null; platform?: string | null } = {},
) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { pushNotificationsEnabled: true },
  });
  if (
    user &&
    (user as { pushNotificationsEnabled: boolean })
      .pushNotificationsEnabled === false
  ) {
    return { registered: false, reason: "disabled" as const };
  }
  const now = new Date();
  await db.pushToken.upsert({
    where: { token },
    update: {
      userId,
      userAgent: meta.userAgent ?? null,
      platform: meta.platform ?? null,
      lastSeenAt: now,
    },
    create: {
      userId,
      token,
      userAgent: meta.userAgent ?? null,
      platform: meta.platform ?? null,
      lastSeenAt: now,
    },
  });
  const topic = await subscribeTokensToTopic([token]);
  return {
    registered: true as const,
    topicSubscribed: topic.successCount > 0,
    topicErrors: topic.errors,
  };
}

/** Remove one token row and unsubscribe it from all_users. When
 *  userId is given, only that user's row is removed. */
export async function removePushToken(token: string, userId?: string) {
  await unsubscribeTokensFromTopic([token]);
  const removed = await db.pushToken.deleteMany({
    where: { token, ...(userId ? { userId } : {}) },
  });
  return { removed: (removed as { count: number }).count };
}

/** Remove every token a user has (master toggle off). */
export async function removeAllPushTokens(userId: string) {
  const rows = await db.pushToken.findMany({
    where: { userId },
    select: { token: true },
  });
  const tokens = (rows as { token: string }[]).map((r) => r.token);
  await unsubscribeTokensFromTopic(tokens);
  const removed = await db.pushToken.deleteMany({ where: { userId } });
  return { removed: (removed as { count: number }).count };
}
