// HatBodol — Telegram listing notifications: review ping,
// decision update, channel post, test message.
// Split out of src/lib/telegram.ts; behaviour unchanged.

import db from "@/lib/db";
import { effectiveFullName } from "@/lib/display-name";
import { getSetting, toBool } from "@/lib/site-settings";
import {
  getSiteUrl,
  getTelegramConfig,
  isPublicHttpsUrl,
  recordTelegramEvent,
  telegramTargetChat,
} from "./config";
import {
  buildTelegramChannelKeyboard,
  buildTelegramChannelMessage,
  buildTelegramDecisionMessage,
  buildTelegramReviewKeyboard,
  buildTelegramReviewMessage,
  type TelegramAreaNode,
  type TelegramListingDetails,
} from "./messages";
import {
  editTelegramMessageDetailed,
  sendTelegramMessageDetailed,
  sendTelegramPhotoDetailed,
  type TelegramSendResult,
} from "./api";

/** Load every field the Telegram review/channel messages need,
 *  including the full Area > Upazila/Thana > District > Division
 *  chain. Seller name is loaded for the admin review message; the
 *  channel builder never renders it. */
export async function getTelegramListingDetails(
  listingId: string,
): Promise<TelegramListingDetails | null> {
  const listing = (await db.listing.findUnique({
    where: { id: listingId },
    select: {
      id: true,
      status: true,
      sellerId: true,
      title: true,
      price: true,
      originalPrice: true,
      description: true,
      module: true,
      condition: true,
      youtubeVideoId: true,
      createdAt: true,
      category: { select: { labelBn: true, labelEn: true } },
      area: {
        select: {
          id: true,
          parentId: true,
          level: true,
          nameBn: true,
          nameEn: true,
        },
      },
      seller: { select: { name: true, firstName: true, displayName: true } },
      images: {
        orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }],
        select: { url: true },
      },
    },
  })) as
    | {
        id: string;
        status: string;
        sellerId: string;
        title: string;
        price: number;
        originalPrice: number | null;
        description: string;
        module: string;
        condition: string;
        youtubeVideoId: string | null;
        createdAt: Date;
        category: { labelBn: string; labelEn: string };
        area: {
          id: string;
          parentId: string | null;
          level: string;
          nameBn: string;
          nameEn: string;
        };
        seller: {
          name: string | null;
          firstName: string | null;
          displayName?: string | null;
        };
        images: { url: string }[];
      }
    | null;
  if (!listing) return null;

  const areaChain: TelegramAreaNode[] = [];
  let area: {
    id: string;
    parentId: string | null;
    level: string;
    nameBn: string;
    nameEn: string;
  } | null = listing.area;
  const seen = new Set<string>();
  while (area && !seen.has(area.id) && areaChain.length < 10) {
    seen.add(area.id);
    areaChain.push({
      level: area.level,
      nameBn: area.nameBn,
      nameEn: area.nameEn,
    });
    if (!area.parentId) break;
    area = (await db.addressNode.findUnique({
      where: { id: area.parentId },
      select: {
        id: true,
        parentId: true,
        level: true,
        nameBn: true,
        nameEn: true,
      },
    })) as typeof area;
  }

  return {
    id: listing.id,
    status: listing.status,
    sellerId: listing.sellerId,
    title: listing.title,
    price: listing.price,
    originalPrice: listing.originalPrice,
    description: listing.description,
    module: listing.module,
    categoryBn: listing.category.labelBn,
    categoryEn: listing.category.labelEn,
    condition: listing.condition,
    areaChain,
    sellerName:
      effectiveFullName(listing.seller) || "Unknown seller",
    createdAt: listing.createdAt,
    photoCount: listing.images.length,
    coverUrl: listing.images[0]?.url ?? "",
    youtubeVideoId: listing.youtubeVideoId,
  };
}

async function telegramProductUrl(listingId: string): Promise<string> {
  const siteUrl = await getSiteUrl();
  return siteUrl ? `${siteUrl}/listing/${listingId}` : "";
}

/** Send once with the View Product button; if Telegram rejects it
 *  over the button URL (or the base is not public HTTPS and the
 *  send fails at all), retry once without View Product so the
 *  message still arrives, and record a diagnostic telling the
 *  admin to set a public site URL. */
async function sendWithViewFallback(
  viewUrl: string,
  send: (withView: boolean) => Promise<TelegramSendResult>,
): Promise<TelegramSendResult> {
  const first = await send(true);
  if (first.ok || !viewUrl) return first;
  const urlRejected =
    /url|button|inline|keyboard|http/i.test(first.description) ||
    !isPublicHttpsUrl(viewUrl);
  if (!urlRejected) return first;
  const second = await send(false);
  const note =
    `View Product button was removed after Telegram rejected its URL (${first.description}). ` +
    "Set a public site URL in Site Settings, Telegram section (deployed domain or tunnel URL).";
  await recordTelegramEvent(false, "view_button_removed", note, { viewUrl });
  return second.ok
    ? { ...second, description: `${second.description} ${note}` }
    : second;
}

/** Notify the admin chat/group that a listing is waiting for
 *  review. The cover photo is the message banner when Telegram can
 *  fetch it; otherwise, and if the photo send fails, the same full
 *  information goes as a text message. Returns false (never
 *  throws) when Telegram is unconfigured or unreachable. */
export async function notifyListingForReview(
  listingId: string,
): Promise<boolean> {
  try {
    const cfg = await getTelegramConfig();
    const target = telegramTargetChat(cfg);
    if (cfg.configError || !cfg.token || !target) {
      await recordTelegramEvent(
        false,
        "review_notification",
        cfg.configError || "Telegram bot token or review chat ID is not configured.",
      );
      return false;
    }
    const details = await getTelegramListingDetails(listingId);
    if (!details) {
      await recordTelegramEvent(
        false,
        "review_notification",
        "Listing was not found for the Telegram review message.",
      );
      return false;
    }
    // Seller identity belongs only in the admin review chat. If the
    // configured target is the public channel fallback, omit it.
    const includeSeller = Boolean(cfg.chatId && target !== cfg.channelId);
    const viewUrl = await telegramProductUrl(details.id);
    const coverUrl = isPublicHttpsUrl(details.coverUrl)
      ? details.coverUrl
      : "";
    let sentAsPhoto = Boolean(coverUrl);
    const sendReview = async (withView: boolean) => {
      const replyMarkup = buildTelegramReviewKeyboard({
        listingId: details.id,
        viewUrl: withView ? viewUrl : "",
        youtubeVideoId: details.youtubeVideoId,
      });
      let result = coverUrl
        ? await sendTelegramPhotoDetailed(
            target,
            coverUrl,
            buildTelegramReviewMessage(details, {
              includeSeller,
              maxLength: 1024,
            }),
            replyMarkup,
          )
        : await sendTelegramMessageDetailed(
            target,
            buildTelegramReviewMessage(details, {
              includeSeller,
              maxLength: 4096,
            }),
            replyMarkup,
          );
      sentAsPhoto = Boolean(coverUrl);
      if (!result.ok && coverUrl) {
        sentAsPhoto = false;
        const photoError = result.description;
        result = await sendTelegramMessageDetailed(
          target,
          buildTelegramReviewMessage(details, {
            includeSeller,
            maxLength: 4096,
          }),
          replyMarkup,
        );
        if (result.ok) {
          result = {
            ...result,
            description: `Cover photo failed (${photoError}); text review message sent.`,
          };
        }
      }
      return result;
    };
    const result = await sendWithViewFallback(viewUrl, sendReview);
    await recordTelegramEvent(
      result.ok,
      "review_notification",
      result.description,
      {
        listingId: details.id,
        chatId: target,
        messageId: result.messageId,
        isPhoto: sentAsPhoto,
        includeSeller,
      },
    );
    return result.ok;
  } catch (error) {
    await recordTelegramEvent(
      false,
      "review_notification",
      error instanceof Error ? error.message : "Unknown Telegram error.",
    );
    return false;
  }
}

/** Send a TEST message with the same English Accept / Deny and
 *  View Product buttons as a real pending-post notification,
 *  clearly labelled as a test. The buttons carry listing id
 *  "test"; the webhook answers them without touching any listing. */
export async function sendTelegramTest(): Promise<TelegramSendResult> {
  try {
    const cfg = await getTelegramConfig();
    const target = telegramTargetChat(cfg);
    if (cfg.configError || !cfg.token || !target) {
      const description =
        cfg.configError ||
        "Telegram bot token or review chat/channel ID is not configured.";
      await recordTelegramEvent(false, "test_message", description);
      return { ok: false, messageId: null, description };
    }
    const text = [
      "🧪 Test Message: HatBodol Telegram Bot",
      "",
      "This is a test of the review message format and buttons.",
      "No listing will be changed.",
      "",
      "Title: (Test) Example Book",
      "Price: Free (৳০)",
      "Area: কাচিঝুলি (Kachijhuli), ময়মনসিংহ সদর (Mymensingh Sadar), ময়মনসিংহ (Mymensingh), ময়মনসিংহ বিভাগ (Mymensingh Division)",
      "Category: HSC",
      "Module: Used Books",
      "Condition: Good",
      "Photos: 0",
      "Video: No",
    ].join("\n");
    const siteUrl = await getSiteUrl();
    const result = await sendWithViewFallback(siteUrl, (withView) =>
      sendTelegramMessageDetailed(
        target,
        text,
        buildTelegramReviewKeyboard({
          listingId: "test",
          viewUrl: withView ? siteUrl : "",
        }),
      ),
    );
    await recordTelegramEvent(result.ok, "test_message", result.description);
    return result;
  } catch (error) {
    const description =
      error instanceof Error ? error.message : "Unknown Telegram error.";
    await recordTelegramEvent(false, "test_message", description);
    return { ok: false, messageId: null, description };
  }
}

/** The test message, rewritten after a button tap. */
export function testDecisionText(approved: boolean): string {
  return [
    "🧪 Test Message: Button Check Complete",
    "",
    approved ? "Pressed: ✅ Accept" : "Pressed: ❌ Deny",
    "No listing was changed.",
  ].join("\n");
}

/** Update the original Telegram review message after a decision
 *  made on the website (admin review list or listing detail bar).
 *  The chat/message identifiers are read from the audit record made
 *  when the review notification was sent, so no schema change is
 *  needed. Older notifications without those identifiers simply
 *  have nothing to update. */
export async function updateTelegramReviewDecisionMessage(
  listingId: string,
  approved: boolean,
): Promise<boolean> {
  try {
    const rows = (await db.auditLog.findMany({
      where: {
        action: "telegram.success",
        entityType: "Telegram",
        entityId: "review_notification",
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { details: true },
    })) as { details: unknown }[];
    const match = rows
      .map((row) => row.details as Record<string, unknown> | null)
      .find(
        (details) =>
          details?.listingId === listingId &&
          typeof details.chatId === "string" &&
          typeof details.messageId === "number",
      );
    if (!match) return false;
    const details = await getTelegramListingDetails(listingId);
    if (!details) return false;
    const chatId = String(match.chatId);
    const messageId = Number(match.messageId);
    const isPhoto =
      typeof match.isPhoto === "boolean" ? match.isPhoto : undefined;
    const edited = await editTelegramMessageDetailed(
      chatId,
      messageId,
      buildTelegramDecisionMessage(details, approved, {
        includeSeller: match.includeSeller === true,
        maxLength: isPhoto ? 1024 : 4096,
      }),
      { isPhoto },
    );
    await recordTelegramEvent(
      edited.ok,
      "message_edit",
      edited.description,
      { listingId, chatId, messageId, isPhoto: isPhoto ?? null },
    );
    return edited.ok;
  } catch (error) {
    await recordTelegramEvent(
      false,
      "message_edit",
      error instanceof Error ? error.message : "Unknown Telegram error.",
      { listingId },
    );
    return false;
  }
}

/** Post an approved (ACTIVE) listing to the configured Telegram
 *  channel. PUBLIC info only: cover photo, full public product
 *  information, detailed area, View Product and Watch Video. No
 *  seller name, phone or exact address, ever. A bad cover photo
 *  falls back to a text post so approval never loses the post. */
export async function postListingToChannel(
  listingId: string,
): Promise<boolean> {
  try {
    const cfg = await getTelegramConfig();
    if (cfg.configError || !cfg.token || !cfg.channelId) {
      if (cfg.configError) {
        await recordTelegramEvent(false, "channel_post", cfg.configError);
      }
      return false;
    }
    const enabled = toBool(
      await getSetting<unknown>(
        "TECHNICAL",
        "telegram_channel_enabled",
        false,
      ),
    );
    if (!enabled) return false;
    const details = await getTelegramListingDetails(listingId);
    if (!details || details.status !== "ACTIVE") return false;
    const viewUrl = await telegramProductUrl(details.id);
    const coverUrl = isPublicHttpsUrl(details.coverUrl)
      ? details.coverUrl
      : "";
    const sendChannel = async (withView: boolean) => {
      const replyMarkup = buildTelegramChannelKeyboard({
        viewUrl: withView ? viewUrl : "",
        youtubeVideoId: details.youtubeVideoId,
      });
      let result = coverUrl
        ? await sendTelegramPhotoDetailed(
            cfg.channelId,
            coverUrl,
            buildTelegramChannelMessage(details, 1024),
            replyMarkup,
          )
        : await sendTelegramMessageDetailed(
            cfg.channelId,
            buildTelegramChannelMessage(details, 4096),
            replyMarkup,
          );
      if (!result.ok && coverUrl) {
        const photoError = result.description;
        result = await sendTelegramMessageDetailed(
          cfg.channelId,
          buildTelegramChannelMessage(details, 4096),
          replyMarkup,
        );
        if (result.ok) {
          result = {
            ...result,
            description: `Cover photo failed (${photoError}); text channel post sent.`,
          };
        }
      }
      return result;
    };
    const result = await sendWithViewFallback(viewUrl, sendChannel);
    await recordTelegramEvent(result.ok, "channel_post", result.description);
    return result.ok;
  } catch (error) {
    await recordTelegramEvent(
      false,
      "channel_post",
      error instanceof Error ? error.message : "Unknown Telegram error.",
    );
    return false;
  }
}
