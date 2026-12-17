// HatBadal — Telegram bot (Phase 6).
// The bot does NOT exist yet: the user creates it with @BotFather and
// pastes the token + chat/channel IDs into Site Settings > Technical
// (see docs/telegram.md). Everything here reads those settings.
// With no token configured the helpers never break the listing flow:
// calls return a typed failure instead of throwing. Failures are also
// written to the audit log so the admin settings page can show the
// last Telegram error instead of failing silently.

// Split into modules under ./telegram/; this file re-exports the
// public API so existing imports keep working.

export {
  bnDigits,
  getDefaultWebhookUrl,
  getSiteUrl,
  getTelegramConfig,
  getTelegramDiagnostics,
  isLocalSiteUrl,
  isPublicHttpsUrl,
  isTelegramConfigured,
  normalizeSiteUrl,
  recordTelegramEvent,
  telegramTargetChat,
  type TelegramConfig,
  type TelegramDiagnostic,
} from "./telegram/config";
export {
  buildTelegramChannelKeyboard,
  buildTelegramChannelMessage,
  buildTelegramDecisionMessage,
  buildTelegramReviewKeyboard,
  buildTelegramReviewMessage,
  formatTelegramArea,
  telegramWatchVideoUrl,
  type TelegramAreaNode,
  type TelegramListingDetails,
} from "./telegram/messages";
export {
  answerTelegramCallback,
  editTelegramMessage,
  editTelegramMessageDetailed,
  sendTelegramMessage,
  sendTelegramMessageDetailed,
  sendTelegramPhoto,
  sendTelegramPhotoDetailed,
  type TelegramEditResult,
  type TelegramSendResult,
} from "./telegram/api";
export {
  getTelegramListingDetails,
  notifyListingForReview,
  postListingToChannel,
  sendTelegramTest,
  testDecisionText,
  updateTelegramReviewDecisionMessage,
} from "./telegram/notify";
export {
  getTelegramWebhookInfo,
  setTelegramWebhook,
  type TelegramWebhookInfo,
} from "./telegram/webhook";
