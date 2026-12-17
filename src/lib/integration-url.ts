// HatBadal — shared URL joining for admin-configured integrations.
// Base URL and endpoint path are separate Site Settings, so the
// Super Admin controls both. Admins paste these values by hand, so
// joining tolerates the common paste shapes without ever guessing
// a different endpoint:
//   - trailing slash on the base, missing or extra leading slash
//     on the path, duplicate slashes inside the path;
//   - the full endpoint pasted as the base URL with the same path
//     also filled in (the path is not appended twice);
//   - a partial overlap, e.g. base ".../api/v2" with path
//     "/v2/purchase-verify" (the shared segments appear once);
//   - the full endpoint as the base URL with an empty path, or a
//     full http(s) URL in the path field with an empty base;
//   - a base URL pasted without its scheme ("api.example.com"),
//     which is read as https.
// Anything that still does not form an http(s) URL returns null,
// and callers treat that as not configured.

function stripSurroundingQuotes(value: string): string {
  let out = value.trim();
  while (
    out.length >= 2 &&
    ((out.startsWith('"') && out.endsWith('"')) ||
      (out.startsWith("'") && out.endsWith("'")) ||
      (out.startsWith("`") && out.endsWith("`")))
  ) {
    out = out.slice(1, -1).trim();
  }
  return out;
}

function segmentsOf(pathname: string): string[] {
  return pathname.split("/").filter((segment) => segment.length > 0);
}

function parseHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url
      : null;
  } catch {
    return null;
  }
}

/** A base URL as pasted, with https assumed when the scheme was
 * left off a host-like value. Relative values stay invalid. */
/** "//host/path" with a real host, as opposed to a path pasted
 * with a doubled leading slash ("//api/v2/..."). */
function isProtocolRelativeHost(value: string): boolean {
  const host = value.slice(2).split("/")[0] ?? "";
  return host.includes(".") || /^localhost(:\d+)?$/i.test(host);
}

function parseBaseUrl(base: string): URL | null {
  if (!base) return null;
  if (/^https?:\/\//i.test(base)) return parseHttpUrl(base);
  if (base.startsWith("//") && isProtocolRelativeHost(base)) {
    return parseHttpUrl(`https:${base}`);
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(base)) return null; // other scheme
  const hostLike = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/|$)/i.test(base);
  const localhost = /^localhost(:\d+)?(\/|$)/i.test(base);
  if (hostLike || localhost) return parseHttpUrl(`https://${base}`);
  return null;
}

export function joinIntegrationUrl(
  baseUrl: string,
  path: string,
): string | null {
  const base = stripSurroundingQuotes(baseUrl ?? "");
  const endpoint = stripSurroundingQuotes(path ?? "");

  // A full URL in the path field is the endpoint, whatever the
  // base holds. Duplicate slashes in its pathname collapse.
  if (
    /^https?:\/\//i.test(endpoint) ||
    (endpoint.startsWith("//") && isProtocolRelativeHost(endpoint))
  ) {
    const url = parseHttpUrl(
      endpoint.startsWith("//") ? `https:${endpoint}` : endpoint,
    );
    if (!url) return null;
    const segments = segmentsOf(url.pathname);
    if (segments.length === 0) return null;
    url.pathname = `/${segments.join("/")}`;
    url.hash = "";
    return url.toString();
  }

  const baseParsed = parseBaseUrl(base);
  if (!baseParsed) return null;
  const baseSegments = segmentsOf(baseParsed.pathname);

  if (!endpoint) {
    // The base alone only counts when it already carries an
    // endpoint path; a bare origin is not configured.
    if (baseSegments.length === 0) return null;
    baseParsed.pathname = `/${baseSegments.join("/")}`;
    baseParsed.hash = "";
    return baseParsed.toString();
  }

  let endpointParsed: URL;
  try {
    // Collapse a doubled leading slash first, or URL parsing
    // would read the first path segment as a host name.
    endpointParsed = new URL(
      endpoint.replace(/^\/+/, "/"),
      "https://placeholder.invalid/",
    );
  } catch {
    return null;
  }
  const endpointSegments = segmentsOf(endpointParsed.pathname);
  if (endpointSegments.length === 0) return null;

  // Longest run where the end of the base path repeats the start
  // of the endpoint path. That run is kept once, so a full
  // endpoint pasted as the base plus the same path field still
  // hits the documented endpoint exactly once.
  let overlap = 0;
  const maxOverlap = Math.min(baseSegments.length, endpointSegments.length);
  for (let k = maxOverlap; k > 0; k -= 1) {
    const baseTail = baseSegments.slice(baseSegments.length - k);
    const endpointHead = endpointSegments.slice(0, k);
    if (baseTail.every((segment, i) => segment === endpointHead[i])) {
      overlap = k;
      break;
    }
  }

  const joined = [...baseSegments, ...endpointSegments.slice(overlap)];
  baseParsed.pathname = `/${joined.join("/")}`;
  baseParsed.search =
    endpointParsed.search ||
    (overlap === endpointSegments.length ? baseParsed.search : "");
  baseParsed.hash = "";
  return baseParsed.toString();
}

/** The stored bearer value with any pasted "Bearer " prefix (and
 * surrounding quotes) removed, so the header never becomes
 * "Bearer Bearer ...". Empty when nothing usable was entered. */
export function normalizeBearerKey(value: string): string {
  let out = stripSurroundingQuotes(value ?? "");
  if (/^bearer:?$/i.test(out)) return "";
  while (/^bearer[:\s]+/i.test(out)) {
    out = stripSurroundingQuotes(out.replace(/^bearer[:\s]+/i, ""));
  }
  return out;
}

/** "Bearer <key>" for the Authorization header, or null when no
 * usable key is configured. */
export function authorizationHeaderValue(value: string): string | null {
  const key = normalizeBearerKey(value);
  return key ? `Bearer ${key}` : null;
}
