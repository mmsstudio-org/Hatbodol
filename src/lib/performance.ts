// HatBadal - Firebase Performance Monitoring, browser side only.
// Automatic page-load and network traces come from the SDK.
// Custom traces wrap post creation and proposal submission.
// Unconfigured Firebase or the performance_enabled Site Settings
// toggle being OFF means a complete no-op. The SDK is dynamically
// imported after hydration and never blocks rendering.

import { ensureFirebaseApp } from "@/lib/firebase-web";

interface TraceLike {
  start: () => void;
  stop: () => void;
}

interface PerformanceLike {
  dataCollectionEnabled: boolean;
  instrumentationEnabled: boolean;
}

let performanceInstance: PerformanceLike | null = null;
let traceFactory:
  | ((performance: PerformanceLike, name: string) => TraceLike)
  | null = null;
let initPromise: Promise<boolean> | null = null;
let settingCheckedAt = 0;
let settingEnabled: boolean | null = null;

async function readSetting(): Promise<boolean> {
  const now = Date.now();
  if (settingEnabled !== null && now - settingCheckedAt < 60_000) {
    return settingEnabled;
  }
  try {
    const res = await fetch("/api/site-info", {
      cache: "no-store",
      credentials: "same-origin",
    });
    if (!res.ok) throw new Error("site-info failed");
    const data = (await res.json()) as { performanceEnabled?: unknown };
    settingEnabled = data.performanceEnabled !== false;
  } catch {
    settingEnabled = false;
  }
  settingCheckedAt = now;
  return settingEnabled;
}

export async function initPerformanceMonitoring(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!(await readSetting())) {
    if (performanceInstance) {
      performanceInstance.dataCollectionEnabled = false;
      performanceInstance.instrumentationEnabled = false;
    }
    return false;
  }
  if (performanceInstance) {
    performanceInstance.dataCollectionEnabled = true;
    performanceInstance.instrumentationEnabled = true;
    return true;
  }
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const app = await ensureFirebaseApp();
        if (!app) return false;
        const perf = await import("firebase/performance");
        const instance = perf.getPerformance(
          app as Parameters<typeof perf.getPerformance>[0],
        ) as unknown as PerformanceLike;
        instance.dataCollectionEnabled = true;
        instance.instrumentationEnabled = true;
        performanceInstance = instance;
        traceFactory = perf.trace as unknown as (
          performance: PerformanceLike,
          name: string,
        ) => TraceLike;
        return true;
      } catch {
        return false;
      }
    })();
  }
  return initPromise;
}

/** Run an async action inside a custom Performance trace. The
 *  trace is best-effort: any SDK problem leaves the action
 *  completely unaffected. */
export async function withPerformanceTrace<T>(
  name: string,
  action: () => Promise<T>,
): Promise<T> {
  let trace: TraceLike | null = null;
  try {
    if (await initPerformanceMonitoring()) {
      if (performanceInstance && traceFactory) {
        trace = traceFactory(performanceInstance, name);
        trace.start();
      }
    }
  } catch {
    trace = null;
  }
  try {
    return await action();
  } finally {
    try {
      trace?.stop();
    } catch {
      /* trace stop is best-effort */
    }
  }
}
