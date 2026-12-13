// HatBodol — Firebase push notifications, server side.
//
// notifyUser() is the central helper: it creates the in-app
// Notification row and sends an FCM push to every device token the
// user registered, in the user's language, with a deep link.
// When Firebase server env is not configured, push silently
// no-ops and in-app notifications work exactly as before. A push
// failure never breaks the action that triggered it.
//
// Tokens: one PushToken row per browser/device, many per user.
// Registering a token that belongs to another user reassigns it,
// so a shared browser never pushes the previous user. Every
// registered token is subscribed to the all_users topic for admin
// broadcasts; removal, logout, disable and pruning unsubscribe it.
//
// Server secrets come from env only (FIREBASE_PROJECT_ID,
// FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) and never reach
// the client.

import db from "@/lib/db";
import {
  PUSH_TOPIC_ALL_USERS,
  buildPushData,
  isFirebaseClientConfigured,
  isFirebaseServerConfigured,
  httpsPushLink,
  isInvalidTokenError,
  missingFirebaseClientEnv,
  missingFirebaseServerEnv,
  normalizePrivateKey,
  privateKeyShape,
  notificationUrl,
  type BroadcastInput,
} from "@/lib/push-shared";

export function isPushServerConfigured(): boolean {
  return isFirebaseServerConfigured(process.env);
}

export function isPushClientConfigured(): boolean {
  return isFirebaseClientConfigured(process.env);
}

/** Configured state for admin and settings screens. Booleans only,
 *  never secret values. */
export function pushConfiguredStatus() {
  const clientProject = (
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? ""
  ).trim();
  const serverProject = (process.env.FIREBASE_PROJECT_ID ?? "").trim();
  const base = (process.env.NEXTAUTH_URL ?? "").trim();
  return {
    serverConfigured: isPushServerConfigured(),
    clientConfigured: isPushClientConfigured(),
    topic: PUSH_TOPIC_ALL_USERS,
    // Diagnostics: env names and booleans only, never values.
    missingClientEnv: missingFirebaseClientEnv(process.env),
    missingServerEnv: missingFirebaseServerEnv(process.env),
    projectIdMatch:
      clientProject && serverProject ? clientProject === serverProject : null,
    privateKey: privateKeyShape(process.env.FIREBASE_PRIVATE_KEY),
    linkScheme: base.startsWith("https://")
      ? "https"
      : base.startsWith("http://")
        ? "http"
        : "relative",
    adminInitError: lastAdminInitError,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let messagingPromise: Promise<any | null> | null = null;
let lastAdminInitError: string | null = null;

/** Lazily initialise firebase-admin once. Returns null when the
 *  server env is not configured or initialisation fails. */
async function getMessaging() {
  if (!isPushServerConfigured()) return null;
  if (!messagingPromise) {
    messagingPromise = (async () => {
      try {
        const { initializeApp, cert, getApps } = await import(
          "firebase-admin/app"
        );
        const { getMessaging } = await import("firebase-admin/messaging");
        const app =
          getApps()[0] ??
          initializeApp({
            credential: cert({
              projectId: process.env.FIREBASE_PROJECT_ID?.trim(),
              clientEmail: process.env.FIREBASE_CLIENT_EMAIL?.trim(),
              privateKey: normalizePrivateKey(
                process.env.FIREBASE_PRIVATE_KEY ?? "",
              ),
            }),
          });
        lastAdminInitError = null;
        return getMessaging(app);
      } catch (e) {
        // Do not cache the failure forever: fixing env and retrying
        // must work without guessing. Record only the error code.
        lastAdminInitError =
          (e as { code?: string })?.code ??
          (e instanceof Error ? e.message.slice(0, 160) : "init_failed");
        console.error("Firebase admin init failed", e);
        messagingPromise = null;
        return null;
      }
    })();
  }
  return messagingPromise;
}

function absoluteUrl(path: string): string {
  if (/^https:\/\//.test(path)) return path;
  const base = (process.env.NEXTAUTH_URL ?? "").replace(/\/$/, "");
  return base ? `${base}${path}` : path;
}

/** Subscribe tokens to the all_users topic. Best effort. */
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

export type NotifyPrefCategory = "proposal" | "reserve" | "report" | "always";

/** Which preference switch gates a notification type's PUSH.
 *  The in-app notification row is always created (bell history);
 *  only the phone/browser push respects the switch. Listing
 *  approval/rejection and donation verification always push,
 *  because they are account-level outcomes the user is waiting
 *  on. Admin broadcasts use the all_users topic and are separate. */
export function prefCategoryForType(type?: string): NotifyPrefCategory {
  switch (type) {
    case "NEW_PROPOSAL":
      return "proposal";
    case "ACCEPTED":
    case "RESERVED":
    case "REMINDER":
    case "EXPIRED":
      return "reserve";
    case "REPORT_UPDATE":
      return "report";
    default:
      return "always";
  }
}

export interface PushMessageInput {
  titleBn: string;
  titleEn: string;
  bodyBn?: string | null;
  bodyEn?: string | null;
  type?: string;
  url?: string;
  notificationId?: string;
  /** Override the preference category derived from type, for
   *  events that reuse a type (proposal decline, sold/revert). */
  pref?: NotifyPrefCategory;
}

/**
 * Send a push to every device token of one user, in their
 * language. Dead tokens are pruned and unsubscribed. Returns
 * counts; silently zero when Firebase is unconfigured, the user
 * has push off, or they have no tokens.
 */
export async function sendPushToUser(
  userId: string,
  input: PushMessageInput,
): Promise<{
  sent: number;
  pruned: number;
  configured: boolean;
  reason:
    | "sent"
    | "unconfigured"
    | "admin_init_failed"
    | "disabled"
    | "pref_off"
    | "no_tokens"
    | "fcm_error";
  errors: { code: string; count: number }[];
  missingEnv: string[];
}> {
  const missingEnv = [
    ...missingFirebaseServerEnv(process.env),
    ...missingFirebaseClientEnv(process.env),
  ];
  const messaging = await getMessaging();
  if (!messaging)
    return {
      sent: 0,
      pruned: 0,
      configured: false,
      reason: isPushServerConfigured()
        ? "admin_init_failed"
        : "unconfigured",
      errors: lastAdminInitError
        ? [{ code: lastAdminInitError, count: 1 }]
        : [],
      missingEnv,
    };
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      lang: true,
      pushNotificationsEnabled: true,
      notifyProposal: true,
      notifyReserve: true,
      notifyReport: true,
    },
  });
  const u = user as {
    lang: string;
    pushNotificationsEnabled: boolean;
    notifyProposal: boolean;
    notifyReserve: boolean;
    notifyReport: boolean;
  } | null;
  if (!u || u.pushNotificationsEnabled === false) {
    return {
      sent: 0,
      pruned: 0,
      configured: true,
      reason: "disabled",
      errors: [],
      missingEnv,
    };
  }
  // Preference gate: the in-app row already exists; only the
  // push is skipped when the matching switch is off.
  const category = input.pref ?? prefCategoryForType(input.type);
  const prefOn =
    category === "always" ||
    (category === "proposal" && u.notifyProposal) ||
    (category === "reserve" && u.notifyReserve) ||
    (category === "report" && u.notifyReport);
  if (!prefOn) {
    return {
      sent: 0,
      pruned: 0,
      configured: true,
      reason: "pref_off",
      errors: [],
      missingEnv,
    };
  }
  const rows = await db.pushToken.findMany({
    where: { userId },
    select: { token: true },
  });
  const tokens = (rows as { token: string }[]).map((r) => r.token);
  if (tokens.length === 0)
    return {
      sent: 0,
      pruned: 0,
      configured: true,
      reason: "no_tokens",
      errors: [],
      missingEnv,
    };

  const bn = u.lang !== "en";
  const url = input.url ?? "/notifications";
  try {
    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: {
        title: bn ? input.titleBn : input.titleEn,
        body: (bn ? input.bodyBn : input.bodyEn) ?? undefined,
      },
      data: buildPushData({
        url,
        type: input.type,
        notificationId: input.notificationId,
      }),
      webpush: {
        // FCM rejects non-https links (localhost included) and
        // fails every token. Omit fcmOptions then; data.url plus
        // the service worker click handler still deep-link.
        ...(httpsPushLink(absoluteUrl(url))
          ? { fcmOptions: { link: httpsPushLink(absoluteUrl(url)) } }
          : {}),
        notification: { icon: "/logo.png" },
      },
    });
    const dead: string[] = [];
    const errorCounts = new Map<string, number>();
    response.responses.forEach(
      (
        r: { success: boolean; error?: { code?: string } },
        i: number,
      ) => {
        if (!r.success) {
          const code = r.error?.code ?? "unknown";
          errorCounts.set(code, (errorCounts.get(code) ?? 0) + 1);
          if (isInvalidTokenError(r.error?.code)) dead.push(tokens[i]);
        }
      },
    );
    if (dead.length > 0) {
      await unsubscribeTokensFromTopic(dead);
      await db.pushToken.deleteMany({ where: { token: { in: dead } } });
    }
    const errors = [...errorCounts].map(([code, count]) => ({
      code,
      count,
    }));
    if (errors.length > 0) console.error("FCM send errors", errors);
    return {
      sent: response.successCount,
      pruned: dead.length,
      configured: true,
      reason: response.successCount > 0 ? "sent" : "fcm_error",
      errors,
      missingEnv,
    };
  } catch (e) {
    console.error("FCM multicast failed", e);
    return {
      sent: 0,
      pruned: 0,
      configured: true,
      reason: "fcm_error",
      errors: [
        { code: (e as { code?: string })?.code ?? "send_failed", count: 1 },
      ],
      missingEnv,
    };
  }
}

export interface NotifyUserInput extends PushMessageInput {
  userId: string;
  type: string;
  listingId?: string | null;
  proposalId?: string | null;
}

/**
 * Central notification helper: create the in-app Notification row
 * (always, so the bell keeps history) and send the matching push
 * (gated by the user's preference switch for that category, see
 * prefCategoryForType). The deep link defaults by type,
 * opening the listing when its slug can be resolved. Push is
 * fire-and-forget after the row exists; its failure never throws.
 */
export async function notifyUser(input: NotifyUserInput) {
  const notification = await db.notification.create({
    data: {
      userId: input.userId,
      type: input.type as never,
      titleBn: input.titleBn,
      titleEn: input.titleEn,
      bodyBn: input.bodyBn ?? null,
      bodyEn: input.bodyEn ?? null,
      listingId: input.listingId ?? null,
      proposalId: input.proposalId ?? null,
    },
  });
  let url = input.url;
  if (!url && input.listingId) {
    const listing = await db.listing
      .findUnique({
        where: { id: input.listingId },
        select: { slug: true },
      })
      .catch(() => null);
    url = notificationUrl(
      input.type,
      (listing as { slug: string } | null)?.slug,
    );
  }
  await sendPushToUser(input.userId, {
    ...input,
    url: url ?? notificationUrl(input.type),
    notificationId: (notification as { id: string }).id,
  }).catch(() => undefined);
  return notification;
}

/** Send an admin broadcast to the all_users topic. */
export async function sendBroadcast(
  input: BroadcastInput,
): Promise<{
  ok: boolean;
  configured: boolean;
  messageId?: string;
  deviceCount: number;
}> {
  const messaging = await getMessaging();
  const deviceCount = await db.pushToken.count().catch(() => 0);
  if (!messaging) return { ok: false, configured: false, deviceCount };
  const url = input.link ?? "/";
  const messageId = await messaging.send({
    topic: PUSH_TOPIC_ALL_USERS,
    notification: { title: input.title, body: input.body },
    data: buildPushData({ url, type: "BROADCAST" }),
    webpush: {
      ...(httpsPushLink(absoluteUrl(url))
        ? { fcmOptions: { link: httpsPushLink(absoluteUrl(url)) } }
        : {}),
      notification: { icon: "/logo.png" },
    },
  });
  return { ok: true, configured: true, messageId, deviceCount };
}
