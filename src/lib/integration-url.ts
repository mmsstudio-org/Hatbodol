// HatBodol — shared URL joining for admin-configured integrations.
// Base URL and endpoint path are separate Site Settings, so the
// Super Admin controls both. A path may also be a full http(s) URL.

export function joinIntegrationUrl(
  baseUrl: string,
  path: string,
): string | null {
  const base = baseUrl.trim();
  const endpoint = path.trim();
  if (!base || !endpoint) return null;
  try {
    const url = /^https?:\/\//i.test(endpoint)
      ? new URL(endpoint)
      : new URL(
          `${base.replace(/\/+$/, "")}/${endpoint.replace(/^\/+/, "")}`,
        );
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}
