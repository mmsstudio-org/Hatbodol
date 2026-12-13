// HatBodol — Firebase Analytics (GA4), browser side only.
//
// Analytics is optional and privacy-first:
// - It initializes only when the public Firebase web config and a
//   measurement ID are present, the browser supports Analytics,
//   and the Site Settings analytics_enabled toggle is ON.
// - Events queued before that check finishes are flushed once, or
//   dropped when Analytics is disabled/unconfigured.
// - No PII is ever sent: parameter sanitising drops email-like and
//   phone-like strings and any key that looks like a transaction,
//   contact or credential field. Callers must still pass only
//   non-personal values (ids, slugs, categories, prices, counts).
// - The SDK is dynamically imported after hydration so it never
//   blocks first paint.

export type AnalyticsValue = string | number | boolean;
export type AnalyticsParams = Record<
  string,
  AnalyticsValue | null | undefined
>;
export type AnalyticsUserProperties = Record<
  string,
  string | boolean | null | undefined
>;

interface AnalyticsLike {
  // Opaque SDK instance; methods are imported alongside it.
  readonly __hatbodolAnalytics?: true;
}

interface AnalyticsSdk {
  logEvent: (
    analytics: AnalyticsLike,
    name: string,
    params?: Record<string, AnalyticsValue>,
  ) => void;
  setUserProperties: (
    analytics: AnalyticsLike,
    properties: Record<string, string | boolean | null>,
  ) => void;
  setAnalyticsCollectionEnabled: (
    analytics: AnalyticsLike,
    enabled: boolean,
  ) => void;
}

interface QueuedEvent {
  name: string;
  params: Record<string, AnalyticsValue>;
}

const MAX_QUEUE = 100;
const SETTING_CHECK_MS = 60 * 1000;
const EVENT_NAME = /^[a-z][a-z0-9_]{0,39}$/;
const PARAM_NAME = /^[a-z][a-z0-9_]{0,39}$/;
const SENSITIVE_KEY =
  /(email|phone|mobile|address|trx|transaction|password|secret|token|credential|contact)/i;
const EMAIL_LIKE = /[^\s@]+@[^\s@]+\.[^\s@]+/;

let analytics: AnalyticsLike | null = null;
let sdk: AnalyticsSdk | null = null;
let initPromise: Promise<boolean> | null = null;
let settingEnabled: boolean | null = null;
let settingCheckedAt = 0;
let collectionEnabled = false;
let queue: QueuedEvent[] = [];
let pendingUserProperties: Record<string, string | boolean | null> = {};
let lastPageViewKey = "";
let lastPageViewAt = 0;

function analyticsConfig() {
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

export function isAnalyticsConfigured(): boolean {
  const c = analyticsConfig();
  return Boolean(
    c.apiKey &&
      c.projectId &&
      c.messagingSenderId &&
      c.appId &&
      c.measurementId,
  );
}

function debugMode(): boolean {
  try {
    return (
      new URLSearchParams(window.location.search).get(
        "analytics_debug",
      ) === "1" ||
      window.localStorage.getItem("hb_analytics_debug") === "1"
    );
  } catch {
    return false;
  }
}

function isPhoneLike(value: string): boolean {
  const compact = value.replace(/[\s()-]/g, "");
  return /^\+?\d{7,}$/.test(compact);
}

export function sanitizeAnalyticsParams(
  params: AnalyticsParams = {},
): Record<string, AnalyticsValue> {
  const out: Record<string, AnalyticsValue> = {};
  for (const [key, raw] of Object.entries(params)) {
    if (!PARAM_NAME.test(key) || SENSITIVE_KEY.test(key)) continue;
    if (raw === null || raw === undefined) continue;
    if (typeof raw === "number") {
      if (Number.isFinite(raw)) out[key] = raw;
      continue;
    }
    if (typeof raw === "boolean") {
      out[key] = raw;
      continue;
    }
    const value = raw.trim().slice(0, 100);
    if (!value || EMAIL_LIKE.test(value) || isPhoneLike(value)) {
      continue;
    }
    out[key] = value;
  }
  if (typeof window !== "undefined" && debugMode()) {
    out.debug_mode = true;
  }
  return out;
}

function sanitizeUserProperties(
  properties: AnalyticsUserProperties,
): Record<string, string | boolean | null> {
  const out: Record<string, string | boolean | null> = {};
  for (const [key, raw] of Object.entries(properties)) {
    if (!PARAM_NAME.test(key) || SENSITIVE_KEY.test(key)) continue;
    if (raw === null) {
      out[key] = null;
    } else if (typeof raw === "boolean") {
      out[key] = raw;
    } else if (typeof raw === "string") {
      const value = raw.trim().slice(0, 36);
      if (value && !EMAIL_LIKE.test(value) && !isPhoneLike(value)) {
        out[key] = value;
      }
    }
  }
  return out;
}

async function readSetting(): Promise<boolean> {
  const now = Date.now();
  if (
    settingEnabled !== null &&
    now - settingCheckedAt < SETTING_CHECK_MS
  ) {
    return settingEnabled;
  }
  try {
    const res = await fetch("/api/site-info", {
      cache: "no-store",
      credentials: "same-origin",
    });
    if (!res.ok) throw new Error("site-info failed");
    const data = (await res.json()) as {
      analyticsEnabled?: unknown;
    };
    settingEnabled = data.analyticsEnabled !== false;
  } catch {
    // A failed settings read must not silently turn collection on
    // for a site that may have disabled it. Retry on the next
    // route/session check after the cache window.
    settingEnabled = false;
  }
  settingCheckedAt = now;
  return settingEnabled;
}

async function initialize(): Promise<boolean> {
  if (typeof window === "undefined" || !isAnalyticsConfigured()) {
    queue = [];
    return false;
  }
  if (!(await readSetting())) {
    queue = [];
    if (analytics && sdk && collectionEnabled) {
      sdk.setAnalyticsCollectionEnabled(analytics, false);
      collectionEnabled = false;
    }
    return false;
  }
  if (analytics && sdk) {
    if (!collectionEnabled) {
      sdk.setAnalyticsCollectionEnabled(analytics, true);
      collectionEnabled = true;
    }
    flushQueue();
    return true;
  }
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const [{ initializeApp, getApps }, analyticsModule] =
          await Promise.all([
            import("firebase/app"),
            import("firebase/analytics"),
          ]);
        if (!(await analyticsModule.isSupported())) return false;
        const config = analyticsConfig();
        const app =
          getApps()[0] ??
          initializeApp({
            apiKey: config.apiKey,
            authDomain: config.authDomain,
            projectId: config.projectId,
            storageBucket: config.storageBucket,
            messagingSenderId: config.messagingSenderId,
            appId: config.appId,
            measurementId: config.measurementId,
          });
        // Manual SPA page_view events below are the source of
        // truth, so the SDK automatic page view stays off and
        // route changes are never double-counted.
        analytics = analyticsModule.initializeAnalytics(app, {
          config: { send_page_view: false },
        }) as AnalyticsLike;
        sdk = {
          logEvent: (instance, name, params) =>
            analyticsModule.logEvent(
              instance as Parameters<
                typeof analyticsModule.logEvent
              >[0],
              name,
              params,
            ),
          setUserProperties: (instance, properties) =>
            analyticsModule.setUserProperties(
              instance as Parameters<
                typeof analyticsModule.setUserProperties
              >[0],
              properties,
            ),
          setAnalyticsCollectionEnabled:
            analyticsModule.setAnalyticsCollectionEnabled as (
              instance: AnalyticsLike,
              enabled: boolean,
            ) => void,
        };
        collectionEnabled = true;
        if (Object.keys(pendingUserProperties).length > 0) {
          sdk.setUserProperties(analytics, pendingUserProperties);
          pendingUserProperties = {};
        }
        flushQueue();
        return true;
      } catch {
        queue = [];
        return false;
      } finally {
        initPromise = null;
      }
    })();
  }
  return initPromise;
}

function flushQueue() {
  if (!analytics || !sdk || !collectionEnabled) return;
  const events = queue;
  queue = [];
  for (const event of events) {
    sdk.logEvent(analytics, event.name, event.params);
  }
}

/** Re-check the admin toggle (throttled) and initialize if needed. */
export function refreshAnalyticsSetting(): void {
  if (typeof window === "undefined" || !isAnalyticsConfigured()) {
    return;
  }
  void initialize();
}

export function trackEvent(
  name: string,
  params: AnalyticsParams = {},
): void {
  if (typeof window === "undefined" || !EVENT_NAME.test(name)) return;
  if (!isAnalyticsConfigured()) return;
  const event = { name, params: sanitizeAnalyticsParams(params) };
  if (analytics && sdk && collectionEnabled) {
    sdk.logEvent(analytics, event.name, event.params);
    return;
  }
  if (settingEnabled === false) return;
  queue = [...queue.slice(-(MAX_QUEUE - 1)), event];
  void initialize();
}

export function trackPageView(path: string, title: string): void {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const key = `${cleanPath}|${title}`;
  const now = Date.now();
  if (key === lastPageViewKey && now - lastPageViewAt < 1000) return;
  lastPageViewKey = key;
  lastPageViewAt = now;
  trackEvent("page_view", {
    page_path: cleanPath,
    page_title: title.slice(0, 100),
    page_location: `${window.location.origin}${cleanPath}`,
  });
}

export function setAnalyticsUserProperties(
  properties: AnalyticsUserProperties,
): void {
  if (typeof window === "undefined" || !isAnalyticsConfigured()) {
    return;
  }
  const clean = sanitizeUserProperties(properties);
  if (Object.keys(clean).length === 0) return;
  if (analytics && sdk && collectionEnabled) {
    sdk.setUserProperties(analytics, clean);
    return;
  }
  pendingUserProperties = { ...pendingUserProperties, ...clean };
  void initialize();
}

export function clearAnalyticsUserProperties(): void {
  setAnalyticsUserProperties({
    role: null,
    home_area_slug: null,
    phone_verified: null,
  });
}

/** Safe search term for GA4: length only when it could be PII. */
export function safeSearchParams(term: string): AnalyticsParams {
  const clean = term.trim().slice(0, 100);
  if (!clean || EMAIL_LIKE.test(clean) || isPhoneLike(clean)) {
    return { search_term_length: clean.length };
  }
  return {
    search_term: clean,
    search_term_length: clean.length,
  };
}
