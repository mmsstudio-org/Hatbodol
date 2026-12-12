// HatBodol — can this user open the admin panel?
// ADMIN / SUPER_ADMIN always can. A plain user can when a dynamic
// role grants a permission (fix batch 4), which the session alone
// does not know, so this asks /api/auth/totp/status once (TanStack
// Query caches it across the header, menus and footer).

"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { apiGet } from "@/lib/api";

export function useAdminAccess(): boolean {
  const { data: session, status } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";
  const { data } = useQuery({
    queryKey: ["auth", "admin-access"],
    queryFn: () =>
      apiGet<{ canPanel?: boolean }>("/api/auth/totp/status"),
    enabled: status === "authenticated" && !isAdmin,
    staleTime: 60_000,
  });
  return isAdmin || data?.canPanel === true;
}
