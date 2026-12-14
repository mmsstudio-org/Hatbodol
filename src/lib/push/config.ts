// HatBodol — push configuration status and Firebase messaging.

import {
  PUSH_TOPIC_ALL_USERS,
  isFirebaseClientConfigured,
  isFirebaseServerConfigured,
  missingFirebaseClientEnv,
  missingFirebaseServerEnv,
  normalizePrivateKey,
  privateKeyShape,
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
export let lastAdminInitError: string | null = null;

/** Lazily initialise firebase-admin once. Returns null when the
 *  server env is not configured or initialisation fails. */
export async function getMessaging() {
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

export function absoluteUrl(path: string): string {
  if (/^https:\/\//.test(path)) return path;
  const base = (process.env.NEXTAUTH_URL ?? "").replace(/\/$/, "");
  return base ? `${base}${path}` : path;
}

