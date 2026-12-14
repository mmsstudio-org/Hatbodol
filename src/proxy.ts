// HatBodol — proxy (Next.js 16; the old "middleware" convention).
// One choke point for API mutations so a route that forgets its own
// guard is still protected, and a baseline nosniff header on API
// responses. Edge-safe: no database, no Node APIs. Non-browser
// callers (Telegram webhook, cron, MCP) send no Origin and no
// Sec-Fetch-Site, so they pass through untouched.

import { NextResponse, type NextRequest } from "next/server";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function proxy(request: NextRequest) {
  const { method } = request;
  if (MUTATING.has(method)) {
    const secFetchSite = request.headers.get("sec-fetch-site");
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    let bad = secFetchSite === "cross-site";
    if (!bad && origin && host) {
      try {
        bad = new URL(origin).host !== host;
      } catch {
        bad = true;
      }
    }
    if (bad) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }
  const res = NextResponse.next();
  res.headers.set("X-Content-Type-Options", "nosniff");
  return res;
}

export const config = {
  matcher: "/api/:path*",
};
