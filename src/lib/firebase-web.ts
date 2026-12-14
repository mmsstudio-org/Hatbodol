// HatBodol - shared Firebase web config for browser SDKs.
// Push, Analytics, Remote Config and Performance all reuse the
// same public web app config. Every feature checks its own
// requirements and stays a silent no-op when unconfigured.

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId: string;
}

export function firebaseWebConfig(): FirebaseWebConfig {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    storageBucket:
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
    measurementId:
      process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ?? "",
  };
}

export function isFirebaseWebConfigured(): boolean {
  const c = firebaseWebConfig();
  return Boolean(c.apiKey && c.projectId && c.messagingSenderId && c.appId);
}

interface FirebaseAppLike {
  readonly __hatbodolFirebaseApp?: true;
}

let appPromise: Promise<FirebaseAppLike | null> | null = null;

/** One shared Firebase app instance for every browser SDK. The
 *  measurement ID is included from the start because app options
 *  are immutable after initialization. */
export function ensureFirebaseApp(): Promise<FirebaseAppLike | null> {
  if (typeof window === "undefined" || !isFirebaseWebConfigured()) {
    return Promise.resolve(null);
  }
  if (!appPromise) {
    appPromise = (async () => {
      try {
        const { getApps, initializeApp } = await import("firebase/app");
        const existing = getApps()[0];
        if (existing) return existing as FirebaseAppLike;
        const c = firebaseWebConfig();
        return initializeApp({
          apiKey: c.apiKey,
          authDomain: c.authDomain || undefined,
          projectId: c.projectId,
          storageBucket: c.storageBucket || undefined,
          messagingSenderId: c.messagingSenderId,
          appId: c.appId,
          measurementId: c.measurementId || undefined,
        }) as FirebaseAppLike;
      } catch {
        return null;
      }
    })();
  }
  return appPromise;
}
