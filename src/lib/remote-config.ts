// HatBodol - Firebase Remote Config, maintenance mode only.
// Announcements stay in the admin panel. This module only reads
// the four maintenance parameters. In-code defaults keep the
// site fully normal when Remote Config is not set up, the web
// config is missing, or the fetch fails (fail open).

import { ensureFirebaseApp } from "@/lib/firebase-web";

export interface MaintenanceState {
  enabled: boolean;
  messageBn: string;
  messageEn: string;
  until: string;
}

export const MAINTENANCE_DEFAULTS: MaintenanceState = {
  enabled: false,
  messageBn:
    "আমরা সাইটটি আরও ভালো করার জন্য কিছু কাজ করছি। কিছুক্ষণ পরে আবার আসুন।",
  messageEn:
    "We are doing some work to make the site better. Please come back in a little while.",
  until: "",
};

export const MAINTENANCE_PARAMETERS = [
  {
    key: "maintenance_enabled",
    type: "BOOLEAN",
    defaultValue: "false",
    description:
      "Turn maintenance mode on or off. Admins always bypass it.",
  },
  {
    key: "maintenance_message_bn",
    type: "STRING",
    defaultValue: MAINTENANCE_DEFAULTS.messageBn,
    description: "Maintenance message shown in Bangla mode.",
  },
  {
    key: "maintenance_message_en",
    type: "STRING",
    defaultValue: MAINTENANCE_DEFAULTS.messageEn,
    description: "Maintenance message shown in English mode.",
  },
  {
    key: "maintenance_until",
    type: "STRING",
    defaultValue: "",
    description:
      "Optional display text, for example: Back by 9:00 PM tonight.",
  },
] as const;

/** Firebase console Remote Config import format. */
export const REMOTE_CONFIG_JSON_TEMPLATE = JSON.stringify(
  {
    parameters: Object.fromEntries(
      MAINTENANCE_PARAMETERS.map((p) => [
        p.key,
        {
          defaultValue: { value: p.defaultValue },
          description: p.description,
          valueType: p.type,
        },
      ]),
    ),
  },
  null,
  2,
);

const FETCH_INTERVAL_MS =
  process.env.NODE_ENV === "production" ? 5 * 60 * 1000 : 60 * 1000;

let cached: MaintenanceState | null = null;
let cachedAt = 0;
let inFlight: Promise<MaintenanceState> | null = null;

export async function fetchMaintenanceState(
  force = false,
): Promise<MaintenanceState> {
  if (typeof window === "undefined") return MAINTENANCE_DEFAULTS;
  const now = Date.now();
  if (!force && cached && now - cachedAt < FETCH_INTERVAL_MS) {
    return cached;
  }
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const app = await ensureFirebaseApp();
      if (!app) return MAINTENANCE_DEFAULTS;
      const rc = await import("firebase/remote-config");
      const remoteConfig = rc.getRemoteConfig(
        app as Parameters<typeof rc.getRemoteConfig>[0],
      );
      remoteConfig.settings.minimumFetchIntervalMillis = FETCH_INTERVAL_MS;
      remoteConfig.settings.fetchTimeoutMillis = 10_000;
      remoteConfig.defaultConfig = {
        maintenance_enabled: MAINTENANCE_DEFAULTS.enabled,
        maintenance_message_bn: MAINTENANCE_DEFAULTS.messageBn,
        maintenance_message_en: MAINTENANCE_DEFAULTS.messageEn,
        maintenance_until: MAINTENANCE_DEFAULTS.until,
      };
      await rc.fetchAndActivate(remoteConfig);
      const state: MaintenanceState = {
        enabled: rc.getBoolean(remoteConfig, "maintenance_enabled"),
        messageBn:
          rc.getString(remoteConfig, "maintenance_message_bn").trim() ||
          MAINTENANCE_DEFAULTS.messageBn,
        messageEn:
          rc.getString(remoteConfig, "maintenance_message_en").trim() ||
          MAINTENANCE_DEFAULTS.messageEn,
        until: rc.getString(remoteConfig, "maintenance_until").trim(),
      };
      cached = state;
      cachedAt = Date.now();
      return state;
    } catch {
      // Fail open: a Remote Config problem must never lock the
      // site or its admin out.
      return cached ?? MAINTENANCE_DEFAULTS;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}
