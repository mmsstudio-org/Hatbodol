// HatBadal — module flags, client-side.
// One shared query of /api/modules for the whole page (nav, gates,
// profile settings). While the flags are still loading, gated
// modules stay hidden: a module that is OFF must never flash on
// first. A failed fetch is an error state with retry, never an
// endless skeleton: useModulesState exposes it, useModules keeps
// the simple list-or-null shape for nav and gates.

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

export function useModulesState() {
  const query = useQuery({
    queryKey: ["modules"],
    queryFn: () =>
      apiGet<{ modules?: ModuleFlagInfo[] }>("/api/modules").then(
        (d) => d.modules ?? [],
      ),
  });
  return {
    modules: query.data ?? null,
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useModules(): ModuleFlagInfo[] | null {
  return useModulesState().modules;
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
