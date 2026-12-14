// HatBodol — Telegram webhook (Phase 6).
// POST /api/telegram/webhook — Telegram calls this when an admin taps
//   Accept / Deny on a review message.
//   approve:<listingId> -> listing ACTIVE, message edited to show it.
//   decline:<listingId> -> listing REJECTED, message edited to show it.
//   Photo review messages are edited by caption; text messages by text.
// Verification: when telegram_webhook_secret is set in Site Settings,
//   Telegram must send it in the X-Telegram-Bot-Api-Secret-Token header.
//   When the secret is empty every request is rejected (503). Non-callback updates are ignored with { ok: true }.

import { after } from "next/server";
import db from "@/lib/db";
import { notifyUser } from "@/lib/push";
import { safeEqual } from "@/lib/timing-safe";
import {
  answerTelegramCallback,
  buildTelegramDecisionMessage,
  editTelegramMessageDetailed,
  getTelegramConfig,
  getTelegramListingDetails,
  postListingToChannel,
  recordTelegramEvent,
  telegramTargetChat,
  testDecisionText,
} from "@/lib/telegram";
import {
  decideGuardianPost,
  decideTutorVerification,
  suspendTutor,
} from "@/lib/tutor-decisions";

interface TelegramUpdate {
  callback_query?: {
    id: string;
    data?: string;
    message?: {
      message_id: number;
      chat?: { id: number | string };
      photo?: unknown[];
      caption?: string;
    };
  };
}

export async function POST(request: Request) {
  const cfg = await getTelegramConfig();
  if (cfg.configError) {
    await recordTelegramEvent(false, "webhook_callback", cfg.configError);
    return Response.json({ error: "Telegram configuration error" }, { status: 500 });
  }
  // Fail closed: without a saved secret nothing is accepted.
  if (!cfg.webhookSecret) {
    await recordTelegramEvent(
      false,
      "webhook_callback",
      "Webhook secret is not set. Save it in Site Settings, then press Set webhook again.",
    );
    return Response.json({ error: "Webhook secret not configured" }, { status: 503 });
  }
  const headerSecret =
    request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
  if (!safeEqual(headerSecret, cfg.webhookSecret)) {
    await recordTelegramEvent(
      false,
      "webhook_callback",
      "Webhook secret mismatch. Save the secret in Site Settings, then press Set webhook again.",
    );
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const query = update.callback_query;
  if (!query?.data) return Response.json({ ok: true });

  const data = query.data;

  // Tutor module buttons: tutor verification, guardian post
  // review, tutor suspend from a report message.
  const tutorActions: Record<
    string,
    (id: string) => Promise<{ ok: boolean; error?: string }>
  > = {
    "tutor_approve:": (id) =>
      decideTutorVerification(id, true, "", null, "telegram"),
    "tutor_deny:": (id) =>
      decideTutorVerification(id, false, "Denied from Telegram", null, "telegram"),
    "guardian_approve:": (id) =>
      decideGuardianPost(id, true, "", null, "telegram"),
    "guardian_deny:": (id) =>
      decideGuardianPost(id, false, "Denied from Telegram", null, "telegram"),
    "tutor_suspend:": (id) =>
      suspendTutor(id, "Suspended from Telegram", null, "telegram"),
  };
  const tutorPrefix = Object.keys(tutorActions).find((prefix) =>
    data.startsWith(prefix),
  );
  if (tutorPrefix) {
    const targetId = data.slice(tutorPrefix.length);
    const result = targetId
      ? await tutorActions[tutorPrefix](targetId)
      : { ok: false, error: "Not found" };
    const label = tutorPrefix.includes("approve")
      ? "Accepted"
      : tutorPrefix.includes("suspend")
        ? "Tutor suspended"
        : "Denied";
    const target = String(query.message?.chat?.id ?? telegramTargetChat(cfg));
    const messageId = query.message?.message_id;
    if (result.ok && target && messageId) {
      const edited = await editTelegramMessageDetailed(
        target,
        messageId,
        `✅ ${label} from Telegram.`,
        { isPhoto: false },
      );
      if (!edited.ok) {
        await recordTelegramEvent(false, "message_edit", edited.description);
      }
    }
    await answerTelegramCallback(
      query.id,
      result.ok ? label : result.error || "Could not complete",
    );
    await recordTelegramEvent(
      result.ok,
      "webhook_callback",
      result.ok
        ? `${label} from Telegram (${tutorPrefix}${targetId}).`
        : `Telegram tutor action failed: ${result.error || "unknown"}`,
    );
    return Response.json({ ok: result.ok });
  }

  const approved = data.startsWith("approve:");
  const declined = data.startsWith("decline:");
  if (!approved && !declined) {
    await answerTelegramCallback(query.id, "Unknown action");
    return Response.json({ ok: true });
  }
  const listingId = data.slice(approved ? "approve:".length : "decline:".length);
  if (!listingId) {
    await answerTelegramCallback(query.id, "Listing not found");
    return Response.json({ ok: true });
  }

  // Test message buttons (listing id "test", sent from the Site
  // Settings test button): answer + rewrite the message so the
  // admin sees the round-trip worked, and touch NO listing, NO
  // notification and NO audit row.
  if (listingId === "test") {
    const target = String(query.message?.chat?.id ?? telegramTargetChat(cfg));
    const messageId = query.message?.message_id;
    if (target && messageId) {
      const edited = await editTelegramMessageDetailed(
        target,
        messageId,
        testDecisionText(approved),
        { isPhoto: false },
      );
      if (!edited.ok) {
        await recordTelegramEvent(false, "message_edit", edited.description);
      }
    }
    await answerTelegramCallback(
      query.id,
      "Test button works. No listing was changed.",
    );
    return Response.json({ ok: true, test: true });
  }

  const listing = await getTelegramListingDetails(listingId);
  if (!listing) {
    await answerTelegramCallback(query.id, "Listing not found");
    return Response.json({ ok: true });
  }
  if (listing.status !== "REVIEW") {
    await answerTelegramCallback(
      query.id,
      "A decision has already been made for this listing",
    );
    return Response.json({ ok: true });
  }

  await db.listing.update({
    where: { id: listing.id },
    data: approved
      ? { status: "ACTIVE", publishedAt: new Date() }
      : {
          status: "REJECTED",
          reviewNote: "Denied from Telegram",
        },
  });
  await notifyUser({
        userId: listing.sellerId,
        type: approved ? "LISTING_APPROVED" : "LISTING_REJECTED",
        titleBn: approved
          ? "আপনার বিজ্ঞাপন অনুমোদিত হয়েছে"
          : "আপনার বিজ্ঞাপন প্রত্যাখ্যান করা হয়েছে",
        titleEn: approved
          ? "Your listing was approved"
          : "Your listing was rejected",
        bodyBn: listing.title,
        bodyEn: listing.title,
        listingId: listing.id,
      }).catch(() => undefined);
  await db.auditLog.create({
    data: {
      actorId: null,
      action: approved
        ? "listing.telegram_approve"
        : "listing.telegram_decline",
      entityType: "Listing",
      entityId: listing.id,
      details: { via: "telegram" },
    },
  });

  // Approved listings also go to the Telegram channel (public info
  // only). Fire-and-forget: a channel failure never breaks approval.
  if (approved) {
    after(async () => {
      await postListingToChannel(listing.id);
    });
  }

  const target = String(query.message?.chat?.id ?? telegramTargetChat(cfg));
  const messageId = query.message?.message_id;
  if (target && messageId) {
    const isPhoto = Array.isArray(query.message?.photo)
      ? query.message.photo.length > 0
      : undefined;
    const includeSeller = Boolean(cfg.chatId && target !== cfg.channelId);
    const edited = await editTelegramMessageDetailed(
      target,
      messageId,
      buildTelegramDecisionMessage(listing, approved, {
        includeSeller,
        maxLength: isPhoto ? 1024 : 4096,
      }),
      { isPhoto },
    );
    if (!edited.ok) {
      await recordTelegramEvent(false, "message_edit", edited.description);
    }
  }
  await answerTelegramCallback(
    query.id,
    approved ? "Listing accepted" : "Listing denied",
  );
  await recordTelegramEvent(
    true,
    "webhook_callback",
    approved ? "Listing accepted from Telegram." : "Listing denied from Telegram.",
  );
  return Response.json({ ok: true, status: approved ? "ACTIVE" : "REJECTED" });
}
