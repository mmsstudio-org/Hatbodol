// HatBodol — module flags, client-side.
// One shared query of /api/modules for the whole page (nav, gates,
// settings). While the flags are still loading, gated modules stay
// hidden: a module that is OFF must never flash on first.

"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export interface ModuleFlagInfo {
  key: string;
  labelBn: string;
  labelEn: string;
  isEnabled: boolean;
  isLocked: boolean;
}

export function useModules(): ModuleFlagInfo[] | null {
  const { data } = useQuery({
    queryKey: ["modules"],
    queryFn: () =>
      apiGet<{ modules?: ModuleFlagInfo[] }>("/api/modules").then(
        (d) => d.modules ?? [],
      ),
  });
  return data ?? null;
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
