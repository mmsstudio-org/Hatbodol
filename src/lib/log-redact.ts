// HatBadal — redact secrets from anything we log (SEC-23).
// MCP keys can travel in ?key=, Telegram secrets used to travel in
// ?secret=, and tokens appear in settings. When a URL or an object
// is written to a log, pass it through here first.

const SECRET_QUERY_KEYS = ["key", "secret", "token", "apikey", "api_key"];

/** Replace secret query values with [REDACTED] but keep the URL
 *  readable. Non-URLs are returned unchanged. */
export function redactUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return input;
  }
  for (const name of SECRET_QUERY_KEYS) {
    if (url.searchParams.has(name)) url.searchParams.set(name, "[REDACTED]");
  }
  return url.toString();
}

const SECRET_FIELD = /(key|secret|token|password|authorization)/i;

/** Deep-copy a value with secret-looking fields masked. Used before
 *  logging a request body or headers. */
export function redactSecrets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SECRET_FIELD.test(k) ? "[REDACTED]" : redactSecrets(v);
    }
    return out;
  }
  return value;
}
