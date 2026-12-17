// HatBadal — Firebase push, browser side.
// Registers this browser/device for the signed-in user, handles
// token refresh by re-registering whenever the token changes, and
// removes the token on logout or toggle off. Everything degrades
// gracefully: unsupported browser, denied permission or missing
// Firebase config simply means no push, in-app still works.

import {
  firebaseClientConfig,
  isFirebaseClientConfigured,
} from "@/lib/push-shared";
import { trackEvent } from "@/lib/analytics";

const TOKEN_STORAGE_KEY = "hb_push_token";
export const PUSH_DISMISSED_KEY = "hb_push_prompt_dismissed_at";
export const PUSH_PROMPT_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export function isPushClientConfigured(): boolean {
  return isFirebaseClientConfigured({
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
    NEXT_PUBLIC_FIREBASE_VAPID_KEY:
      process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  });
}

function clientConfig() {
  return firebaseClientConfig({
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
    NEXT_PUBLIC_FIREBASE_VAPID_KEY:
      process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  });
}

export function storedPushToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function storePushToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Private mode storage failure: push still works this session.
  }
}

export function pushPromptDismissedRecently(): boolean {
  try {
    const at = Number(localStorage.getItem(PUSH_DISMISSED_KEY) ?? 0);
    return at > 0 && Date.now() - at < PUSH_PROMPT_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function dismissPushPrompt() {
  try {
    localStorage.setItem(PUSH_DISMISSED_KEY, String(Date.now()));
  } catch {
    // Ignore storage failures.
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let messagingPromise: Promise<any | null> | null = null;

async function getClientMessaging() {
  if (!isPushSupported() || !isPushClientConfigured()) return null;
  if (!messagingPromise) {
    messagingPromise = (async () => {
      try {
        const { initializeApp, getApps } = await import("firebase/app");
        const { getMessaging, isSupported } = await import(
          "firebase/messaging"
        );
        if (!(await isSupported())) {
          messagingPromise = null;
          return null;
        }
        const config = clientConfig();
        const app =
          getApps()[0] ??
          initializeApp({
            apiKey: config.apiKey,
            authDomain: config.authDomain,
            projectId: config.projectId,
            storageBucket: config.storageBucket,
            messagingSenderId: config.messagingSenderId,
            appId: config.appId,
            measurementId: config.measurementId || undefined,
          });
        return getMessaging(app);
      } catch (e) {
        console.error("Firebase client init failed", e);
        messagingPromise = null;
        return null;
      }
    })();
  }
  return messagingPromise;
}

export type RegisterPushResult =
  | { ok: true; token: string; topicSubscribed?: boolean }
  | {
      ok: false;
      reason: "unsupported" | "unconfigured" | "denied" | "disabled" | "failed";
      detail?: string;
    };

/**
 * Get this browser's FCM token and register it for the signed-in
 * user. Asks for permission only when `requestPermission` is true
 * (an explicit Enable tap); silent refresh passes false and only
 * runs when permission is already granted. A changed token is
 * re-registered, which also re-subscribes it to all_users.
 */
export async function registerPush(
  requestPermission: boolean,
  options: { userId?: string; force?: boolean } = {},
): Promise<RegisterPushResult> {
  if (!isPushSupported()) return { ok: false, reason: "unsupported" };
  if (!isPushClientConfigured()) return { ok: false, reason: "unconfigured" };
  try {
    let permission = Notification.permission;
    if (permission === "default" && requestPermission) {
      permission = await Notification.requestPermission();
    }
    if (requestPermission) {
      trackEvent("push_permission_result", {
        result: permission === "granted" ? "granted" : "denied",
      });
    }
    if (permission !== "granted") return { ok: false, reason: "denied" };
    const messaging = await getClientMessaging();
    if (!messaging) return { ok: false, reason: "unsupported" };
    const { getToken } = await import("firebase/messaging");
    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js",
    );
    // Pick up a fixed SW instead of an old no-op one from when
    // Firebase was unconfigured.
    await registration.update().catch(() => undefined);
    const token = await getToken(messaging, {
      vapidKey: clientConfig().vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (!token) return { ok: false, reason: "failed" };
    // Activity refresh without a write on every page load: the
    // same token for the same user re-registers (refreshing
    // lastSeenAt) at most once a day. A different user on this
    // browser always registers, so the row is reassigned.
    const refreshKey = `hb_push_registered_${options.userId ?? "me"}`;
    if (!options.force && storedPushToken() === token) {
      try {
        const last = Number(localStorage.getItem(refreshKey) ?? 0);
        if (last > 0 && Date.now() - last < 24 * 60 * 60 * 1000) {
          return { ok: true, token };
        }
      } catch {
        // Storage unavailable: fall through and register.
      }
    }
    const res = await fetch("/api/push/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        platform: navigator.platform ?? null,
      }),
    });
    if (!res.ok)
      return {
        ok: false,
        reason: "failed",
        detail: `token_post_http_${res.status}`,
      };
    const data = (await res.json().catch(() => null)) as {
      registered?: boolean;
      reason?: string;
      topicSubscribed?: boolean;
    } | null;
    if (data?.registered === false) return { ok: false, reason: "disabled" };
    storePushToken(token);
    try {
      localStorage.setItem(refreshKey, String(Date.now()));
    } catch {
      // Ignore storage failures.
    }
    return { ok: true, token, topicSubscribed: data?.topicSubscribed };
  } catch (e) {
    console.error("Push registration failed", e);
    return {
      ok: false,
      reason: "failed",
      detail:
        (e as { code?: string })?.code ??
        (e instanceof Error ? e.message.slice(0, 120) : "register_failed"),
    };
  }
}

/** Remove this browser's token server-side and locally. Used on
 *  logout and toggle off. Best effort: failures are swallowed so
 *  logout never blocks, and reassignment on next login protects. */
export async function removePushToken(): Promise<void> {
  const token = storedPushToken();
  storePushToken(null);
  if (token) {
    await fetch("/api/push/tokens", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
      keepalive: true,
    }).catch(() => undefined);
  }
  try {
    const messaging = await getClientMessaging();
    if (messaging) {
      const { deleteToken } = await import("firebase/messaging");
      await deleteToken(messaging).catch(() => undefined);
    }
  } catch {
    // Ignore: the server row is already removed.
  }
}

/** Foreground messages: calls back with title/body/url so the app
 *  can toast and refresh the notification bell. Returns an
 *  unsubscribe function. */
export async function onForegroundPush(
  handler: (msg: { title: string; body: string; url: string }) => void,
): Promise<() => void> {
  const messaging = await getClientMessaging();
  if (!messaging) return () => undefined;
  const { onMessage } = await import("firebase/messaging");
  return onMessage(messaging, (payload) => {
    handler({
      title: payload.notification?.title ?? "HatBadal",
      body: payload.notification?.body ?? "",
      url: payload.data?.url ?? "/notifications",
    });
  });
}
