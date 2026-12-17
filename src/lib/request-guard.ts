// HatBadal — shared request guard for state-changing API routes.
// NextAuth cookies are SameSite=Lax, which already stops most
// cross-site POSTs; this is defence in depth. It rejects a request
// when a browser reports it as cross-site, or when Origin disagrees
// with Host, and (optionally) requires a JSON content type. Non-
// browser callers (Telegram webhook, cron, MCP) send neither header
// and are unaffected.

export function assertSameOrigin(request: Request): Response | null {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    // A missing/sandboxed Origin ("null") is also refused: a real
    // same-site fetch always carries the site origin.
    if (!originHost || originHost !== host) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

/** Reject a body that is not JSON (a text/plain form post, say). */
export function assertJsonContentType(request: Request): Response | null {
  const ct = (request.headers.get("content-type") ?? "").toLowerCase();
  if (!ct.includes("application/json")) {
    return Response.json(
      { error: "Unsupported Media Type" },
      { status: 415 },
    );
  }
  return null;
}

/** Both checks: origin then content type. */
export function guardJsonMutation(request: Request): Response | null {
  return assertSameOrigin(request) ?? assertJsonContentType(request);
}
