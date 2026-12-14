// HatBodol — send a push to one user's registered devices.

import db from "@/lib/db";
import {
  buildPushData,
  httpsPushLink,
  isInvalidTokenError,
  missingFirebaseClientEnv,
  missingFirebaseServerEnv,
} from "@/lib/push-shared";
import {
  absoluteUrl, getMessaging, isPushServerConfigured, lastAdminInitError,
} from "./config";
import { unsubscribeTokensFromTopic } from "./tokens";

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
