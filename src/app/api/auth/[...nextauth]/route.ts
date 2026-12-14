// HatBodol — NextAuth handlers, with an IP rate limit on sign-in
// attempts. Only POSTs to the sign-in / callback paths count;
// session reads and sign-out are never limited. The limit is the
// admin-set rate_limit_auth_ip_per_hour (0 turns it off).

import type { NextRequest } from "next/server";
import { handlers } from "@/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

export const GET = handlers.GET;

export async function POST(request: NextRequest) {
  const { pathname } = new URL(request.url);
  if (
    pathname.includes("/api/auth/signin") ||
    pathname.includes("/api/auth/callback")
  ) {
    const limited = await enforceRateLimit({
      bucket: "auth_signin",
      request,
      ipLimitKey: "rate_limit_auth_ip_per_hour",
    failClosed: true,
    });
    if (limited) return limited;
  }
  return handlers.POST(request);
}
