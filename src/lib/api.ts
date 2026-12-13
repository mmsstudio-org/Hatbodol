// HatBodol — shared client API helpers for TanStack Query.
// apiGet throws on a non-OK response so useQuery sees the error; the
// server's `error` string is used as the message when present.

export async function apiGet<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new Error(await errorMessage(res));
  }
  return (await res.json()) as T;
}

/** Same as apiGet but for POST/PATCH/DELETE, used inside useMutation. */
export async function apiSend<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new Error(await errorMessage(res));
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
