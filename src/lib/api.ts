// HatBadal — shared client API helpers for TanStack Query.
// apiGet throws on a non-OK response so useQuery sees the error; the
// server's `error` string is used as the message when present.
//
// The thrown error is an ApiError carrying the HTTP status, so a
// page can tell "guest, sign in first" (401) apart from a real
// load failure (retry). Before this, the status was thrown away
// and every auth-required page showed "did not load" to guests.

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** True when the error is a 401: signed out, not a load failure. */
export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export async function apiGet<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new ApiError(await errorMessage(res), res.status);
  }
  return (await res.json()) as T;
}

/** Same as apiGet but for POST/PATCH/DELETE, used inside useMutation. */
export async function apiSend<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new ApiError(await errorMessage(res), res.status);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

/** Read the server error message without throwing when the body is empty. */
async function errorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: unknown };
    if (typeof data.error === "string" && data.error) return data.error;
  } catch {
    /* body was not JSON */
  }
  return "কিছু ভুল হয়েছে";
}
