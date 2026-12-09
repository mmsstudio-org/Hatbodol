// HatBodol — module flags, client-side.
// One shared fetch of /api/modules for the whole page (nav, gates,
// settings). While the flags are still loading, gated modules stay
// hidden: a module that is OFF must never flash on first.

"use client";

import { useEffect, useState } from "react";

export interface ModuleFlagInfo {
  key: string;
  labelBn: string;
  labelEn: string;
  isEnabled: boolean;
  isLocked: boolean;
}

let cachedPromise: Promise<ModuleFlagInfo[]> | null = null;

function fetchModules(): Promise<ModuleFlagInfo[]> {
  if (!cachedPromise) {
    cachedPromise = fetch("/api/modules")
      .then(async (r) => {
        if (!r.ok) return [];
        const d = (await r.json()) as { modules?: ModuleFlagInfo[] };
        return d.modules ?? [];
      })
      .catch(() => []);
  }
  return cachedPromise;
}

export function useModules(): ModuleFlagInfo[] | null {
  const [modules, setModules] = useState<ModuleFlagInfo[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    void fetchModules().then((m) => {
      if (!cancelled) setModules(m);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return modules;
}

/** Books is the primary feature and is always on. */
export function isModuleOn(
  modules: ModuleFlagInfo[] | null,
  key: string,
): boolean {
  if (key === "books") return true;
  if (!modules) return false;
  return modules.find((m) => m.key === key)?.isEnabled ?? false;
}
