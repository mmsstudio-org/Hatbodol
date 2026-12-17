// HatBadal — notifyUser (in-app row + push) and broadcasts.

import db from "@/lib/db";
import {
  PUSH_TOPIC_ALL_USERS,
  buildPushData,
  httpsPushLink,
  notificationUrl,
  type BroadcastInput,
} from "@/lib/push-shared";
import { absoluteUrl, getMessaging } from "./config";
import { maybeSendEmailNotification } from "@/lib/email-notifications";
import {
  sendPushToUser,
  type PushMessageInput,
} from "./send";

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
  const finalUrl = url ?? notificationUrl(input.type);
  await sendPushToUser(input.userId, {
    ...input,
    url: finalUrl,
    notificationId: (notification as { id: string }).id,
  }).catch(() => undefined);
  // Email for key events; internally gated by the admin toggle,
  // SMTP config and the user's opt-out, never throws.
  await maybeSendEmailNotification({
    userId: input.userId,
    type: input.type,
    titleBn: input.titleBn,
    titleEn: input.titleEn,
    bodyBn: input.bodyBn,
    bodyEn: input.bodyEn,
    url: finalUrl,
  });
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
