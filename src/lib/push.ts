// HatBadal — Firebase push notifications, server side.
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

// Split into modules under ./push/; this file re-exports the
// public API so existing imports keep working.

export {
  isPushClientConfigured,
  isPushServerConfigured,
  pushConfiguredStatus,
} from "./push/config";
export {
  registerPushToken,
  removeAllPushTokens,
  removePushToken,
  subscribeTokensToTopic,
  unsubscribeTokensFromTopic,
} from "./push/tokens";
export {
  prefCategoryForType,
  sendPushToUser,
  type NotifyPrefCategory,
  type PushMessageInput,
} from "./push/send";
export {
  notifyUser,
  sendBroadcast,
  type NotifyUserInput,
} from "./push/notify";
