// HatBodol — Firebase push, shared pure helpers.
// No Firebase import here, so the smoke test and client code can
// use these directly. Server sending lives in src/lib/push.ts.

export const PUSH_TOPIC_ALL_USERS = "all_users";

export const MAX_BROADCAST_TITLE_LENGTH = 100;
export const MAX_BROADCAST_BODY_LENGTH = 300;
export const MAX_BROADCAST_LINK_LENGTH = 500;
export const MAX_PUSH_TOKEN_LENGTH = 4096;

type EnvLike = Record<string, string | undefined>;

/** Client public Firebase config from NEXT_PUBLIC env. The VAPID
 *  key is required too: without it the browser cannot register. */
export function firebaseClientConfig(env: EnvLike) {
  return {
    apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
    messagingSenderId: env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
    appId: env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
    measurementId: env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ?? "",
    vapidKey: env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ?? "",
  };
}

export function isFirebaseClientConfigured(env: EnvLike): boolean {
  const c = firebaseClientConfig(env);
  return Boolean(c.apiKey && c.projectId && c.messagingSenderId && c.appId && c.vapidKey);
}

/** Server service-account config. Secrets stay server-side only. */
export function isFirebaseServerConfigured(env: EnvLike): boolean {
  return Boolean(
    env.FIREBASE_PROJECT_ID &&
      env.FIREBASE_CLIENT_EMAIL &&
      env.FIREBASE_PRIVATE_KEY,
  );
}

/** Service account private keys are pasted with literal \n escapes;
 *  turn them back into real newlines for firebase-admin. */
export function normalizePrivateKey(raw: string): string {
  return raw.replace(/\\n/g, "\n");
}

/** A registration token from the browser: non-empty text within a
 *  generous cap. Returns the trimmed token or null. */
export function validatePushToken(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const token = raw.trim();
  if (!token || token.length > MAX_PUSH_TOKEN_LENGTH) return null;
  return token;
}

/** FCM error codes that mean the token itself is dead and its row
 *  should be pruned. Other errors (quota, payload) keep the row. */
export function isInvalidTokenError(code: string | undefined): boolean {
  return (
    code === "messaging/registration-token-not-registered" ||
    code === "messaging/invalid-registration-token"
  );
}

export interface BroadcastInput {
  title: string;
  body: string;
  link: string | null;
}

/**
 * Validate an admin broadcast. Title and body are required within
 * caps. The link is optional and must be a same-site path or an
 * https URL, never javascript: or another scheme.
 */
export function validateBroadcast(raw: {
  title?: unknown;
  body?: unknown;
  link?: unknown;
}): { value: BroadcastInput } | { error: string } {
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const body = typeof raw.body === "string" ? raw.body.trim() : "";
  const linkRaw = typeof raw.link === "string" ? raw.link.trim() : "";
  if (!title) return { error: "Broadcast title is required" };
  if (title.length > MAX_BROADCAST_TITLE_LENGTH) {
    return {
      error: `Broadcast title is too long (max ${MAX_BROADCAST_TITLE_LENGTH} characters)`,
    };
  }
  if (!body) return { error: "Broadcast body is required" };
  if (body.length > MAX_BROADCAST_BODY_LENGTH) {
    return {
      error: `Broadcast body is too long (max ${MAX_BROADCAST_BODY_LENGTH} characters)`,
    };
  }
  let link: string | null = null;
  if (linkRaw) {
    if (linkRaw.length > MAX_BROADCAST_LINK_LENGTH) {
      return { error: "Broadcast link is too long" };
    }
    if (linkRaw.startsWith("/") && !linkRaw.startsWith("//")) {
      link = linkRaw;
    } else {
      try {
        const url = new URL(linkRaw);
        if (url.protocol !== "https:") {
          return { error: "Broadcast link must be a site path or an https URL" };
        }
        link = url.toString();
      } catch {
        return { error: "Broadcast link must be a site path or an https URL" };
      }
    }
  }
  return { value: { title, body, link } };
}

/** Deep link for a notification tap, by type. Listing notifications
 *  open the listing when its slug is known. */
export function notificationUrl(
  type: string,
  listingSlug?: string | null,
): string {
  switch (type) {
    case "NEW_PROPOSAL":
    case "ACCEPTED":
    case "RESERVED":
      return "/proposals";
    case "LISTING_APPROVED":
      return listingSlug ? `/listing/${listingSlug}` : "/my-listings";
    case "LISTING_REJECTED":
    case "EXPIRED":
      return "/my-listings";
    default:
      return "/notifications";
  }
}

/** The FCM data payload. All values must be strings. */
export function buildPushData(input: {
  url: string;
  type?: string;
  notificationId?: string;
}): Record<string, string> {
  return {
    url: input.url,
    ...(input.type ? { type: input.type } : {}),
    ...(input.notificationId
      ? { notificationId: input.notificationId }
      : {}),
  };
}
