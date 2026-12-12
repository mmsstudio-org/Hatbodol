// HatBodol — Telegram webhook (Phase 6).
// POST /api/telegram/webhook — Telegram calls this when an admin taps
//   Approve / Decline on a review message.
//   approve:<listingId> -> listing ACTIVE, message edited to show it.
//   decline:<listingId> -> listing REJECTED, message edited to show it.
// Verification: when telegram_webhook_secret is set in Site Settings,
//   Telegram must send it as ?secret= or as the
//   X-Telegram-Bot-Api-Secret-Token header (the setWebhook call in
//   docs/telegram.md sends it as the header). When the secret is empty
//   the webhook accepts without verification — set it once the bot
//   exists. Non-callback updates are ignored with { ok: true }.

import { after } from "next/server";
import db from "@/lib/db";
import {
  answerTelegramCallback,
  editTelegramMessage,
  getTelegramConfig,
  postListingToChannel,
  recordTelegramEvent,
  reviewDecisionText,
  telegramTargetChat,
  testDecisionText,
  type ReviewListing,
} from "@/lib/telegram";

interface TelegramUpdate {
  callback_query?: {
    id: string;
    data?: string;
    message?: {
      message_id: number;
      chat?: { id: number | string };
    };
  };
}

export async function POST(request: Request) {
  const cfg = await getTelegramConfig();
  if (cfg.configError) {
    await recordTelegramEvent(false, "webhook_callback", cfg.configError);
    return Response.json({ error: "Telegram configuration error" }, { status: 500 });
  }
  // Verify the webhook when a secret is configured.
  if (cfg.webhookSecret) {
    const url = new URL(request.url);
    const querySecret = url.searchParams.get("secret") ?? "";
    const headerSecret =
      request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
    if (querySecret !== cfg.webhookSecret && headerSecret !== cfg.webhookSecret) {
      await recordTelegramEvent(
        false,
        "webhook_callback",
        "Webhook secret mismatch. Save the secret in Site Settings, then press Set webhook again.",
      );
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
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
  const approved = data.startsWith("approve:");
  const declined = data.startsWith("decline:");
  if (!approved && !declined) {
    await answerTelegramCallback(query.id, "অজানা নির্দেশ");
    return Response.json({ ok: true });
  }
  const listingId = data.slice(approved ? "approve:".length : "decline:".length);
  if (!listingId) {
    await answerTelegramCallback(query.id, "বিজ্ঞাপন পাওয়া যায়নি");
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
      await editTelegramMessage(
        target,
        messageId,
        testDecisionText(approved),
      );
    }
    await answerTelegramCallback(
      query.id,
      "টেস্ট বাটন কাজ করছে — কোনো বিজ্ঞাপন বদলায়নি",
    );
    return Response.json({ ok: true, test: true });
  }

  const listing = (await db.listing.findUnique({
    where: { id: listingId },
    include: { area: { select: { nameBn: true } } },
  })) as
    | {
        id: string;
        status: string;
        sellerId: string;
        title: string;
        price: number;
        area: { nameBn: string } | null;
      }
    | null;
  if (!listing) {
    await answerTelegramCallback(query.id, "বিজ্ঞাপনটি পাওয়া যায়নি");
    return Response.json({ ok: true });
  }
  if (listing.status !== "REVIEW") {
    await answerTelegramCallback(
      query.id,
      "এই বিজ্ঞাপনের সিদ্ধান্ত আগেই নেওয়া হয়েছে",
    );
    return Response.json({ ok: true });
  }

  const reviewListing: ReviewListing = {
    id: listing.id,
    title: listing.title,
    price: listing.price,
    areaName: listing.area?.nameBn ?? "",
  };

  await db.listing.update({
    where: { id: listing.id },
    data: approved
      ? { status: "ACTIVE", publishedAt: new Date() }
      : {
          status: "REJECTED",
          reviewNote: "Telegram থেকে প্রত্যাখ্যান করা হয়েছে",
        },
  });
  await db.notification
    .create({
      data: {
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
      },
    })
    .catch(() => undefined);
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
    await editTelegramMessage(
      target,
      messageId,
      reviewDecisionText(reviewListing, approved),
    );
  }
  await answerTelegramCallback(
    query.id,
    approved ? "অনুমোদিত হয়েছে" : "প্রত্যাখ্যান করা হয়েছে",
  );
  await recordTelegramEvent(
    true,
    "webhook_callback",
    approved ? "Listing approved from Telegram." : "Listing declined from Telegram.",
  );
  return Response.json({ ok: true, status: approved ? "ACTIVE" : "REJECTED" });
}
